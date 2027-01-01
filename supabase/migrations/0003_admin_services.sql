-- B-VERTE admin services: reports, audit log, bans and audited RPCs.
-- Apply after 0001_create_bverte_schema.sql and 0002_admin.sql.

alter table public.profiles add column if not exists banned boolean not null default false;
alter table public.profiles add column if not exists banned_reason text not null default '';

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text not null default '',
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id) on delete set null
);

create unique index if not exists reports_open_unique
  on public.reports (post_id, reporter_id)
  where status = 'open';
create index if not exists reports_status_created_idx
  on public.reports (status, created_at desc);

alter table public.reports enable row level security;

create table if not exists public.admin_audit_log (
  id bigserial primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_log_created_idx
  on public.admin_audit_log (created_at desc);

alter table public.admin_audit_log enable row level security;

-- The browser can read its own reports and (for admins) the audit log.
-- All writes go through the security-definer functions below.
revoke all on table public.reports from anon, authenticated;
revoke all on table public.admin_audit_log from anon, authenticated;
grant select on table public.reports to authenticated;
grant select on table public.admin_audit_log to authenticated;

-- A banned member can read the public feed but cannot publish or like.
create or replace function public.is_banned()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and banned
  );
$$;

revoke all on function public.is_banned() from public;
grant execute on function public.is_banned() to authenticated, anon;

-- Replace the direct admin table policies with audited server functions.
-- From this migration on, admins cannot quietly change rows from the browser.
drop policy if exists "posts admin update" on public.posts;
drop policy if exists "posts admin delete" on public.posts;
drop policy if exists "profiles admin update" on public.profiles;

-- Harden writes for banned accounts.
drop policy if exists "posts insert own" on public.posts;
create policy "posts insert own" on public.posts
  for insert to authenticated
  with check (auth.uid() = author_id and not public.is_banned());

drop policy if exists "posts update own" on public.posts;
create policy "posts update own" on public.posts
  for update to authenticated
  using (auth.uid() = author_id and not public.is_banned())
  with check (auth.uid() = author_id and not public.is_banned());

drop policy if exists "likes insert own" on public.likes;
create policy "likes insert own" on public.likes
  for insert to authenticated
  with check (auth.uid() = user_id and not public.is_banned());

-- Members see their own reports; admins see the whole moderation queue.
drop policy if exists "reports select own" on public.reports;
create policy "reports select own" on public.reports
  for select to authenticated
  using (reporter_id = auth.uid());

drop policy if exists "reports admin read" on public.reports;
create policy "reports admin read" on public.reports
  for select to authenticated
  using (public.is_admin());

-- Audit log: admins read it, nobody edits or deletes it from the client.
drop policy if exists "audit admin read" on public.admin_audit_log;
create policy "audit admin read" on public.admin_audit_log
  for select to authenticated
  using (public.is_admin());

-- Keep non-admins from changing the new moderation fields.
create or replace function public.guard_profile_admin_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.is_admin := false;
      new.verified := false;
      new.banned := false;
      new.banned_reason := '';
    else
      if new.is_admin is distinct from old.is_admin then
        raise exception 'Only administrators can change is_admin';
      end if;
      if new.verified is distinct from old.verified then
        raise exception 'Only administrators can change verified';
      end if;
      if new.banned is distinct from old.banned then
        raise exception 'Only administrators can change banned';
      end if;
      if new.banned_reason is distinct from old.banned_reason then
        raise exception 'Only administrators can change banned_reason';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Audited admin functions
-- ---------------------------------------------------------------------------

create or replace function public.admin_set_post_hidden(p_post_id uuid, p_hidden boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  select author_id into v_author from public.posts where id = p_post_id;
  if v_author is null then
    raise exception 'Post not found';
  end if;
  update public.posts set hidden = p_hidden where id = p_post_id;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    case when p_hidden then 'hide_post' else 'unhide_post' end,
    'post',
    p_post_id::text,
    jsonb_build_object('hidden', p_hidden, 'author_id', v_author)
  );
end;
$$;

create or replace function public.admin_delete_post(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
  v_body text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  select author_id, left(body, 160) into v_author, v_body
  from public.posts where id = p_post_id;
  if v_author is null then
    raise exception 'Post not found';
  end if;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, details)
  values (
    auth.uid(), 'delete_post', 'post', p_post_id::text,
    jsonb_build_object('author_id', v_author, 'body', v_body)
  );
  delete from public.posts where id = p_post_id;
end;
$$;

create or replace function public.admin_set_profile_verified(p_profile_id uuid, p_verified boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  update public.profiles set verified = p_verified where id = p_profile_id;
  if not found then
    raise exception 'Profile not found';
  end if;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    case when p_verified then 'verify_user' else 'unverify_user' end,
    'profile', p_profile_id::text, jsonb_build_object('verified', p_verified)
  );
end;
$$;

create or replace function public.admin_set_profile_admin(p_profile_id uuid, p_is_admin boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_profile_id = auth.uid() and not p_is_admin then
    raise exception 'You cannot remove your own administrator rights';
  end if;
  if not p_is_admin and exists (
    select 1 from public.profiles where id = p_profile_id and is_admin
  ) and (select count(*) from public.profiles where is_admin) <= 1 then
    raise exception 'At least one administrator is required';
  end if;
  update public.profiles set is_admin = p_is_admin where id = p_profile_id;
  if not found then
    raise exception 'Profile not found';
  end if;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    case when p_is_admin then 'promote_admin' else 'demote_admin' end,
    'profile', p_profile_id::text, jsonb_build_object('is_admin', p_is_admin)
  );
end;
$$;

create or replace function public.admin_set_profile_banned(p_profile_id uuid, p_banned boolean, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'You cannot ban yourself';
  end if;
  if p_banned and exists (
    select 1 from public.profiles where id = p_profile_id and is_admin
  ) then
    raise exception 'An administrator cannot be banned';
  end if;
  update public.profiles
  set banned = p_banned,
      banned_reason = case when p_banned then left(coalesce(p_reason, ''), 500) else '' end
  where id = p_profile_id;
  if not found then
    raise exception 'Profile not found';
  end if;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    case when p_banned then 'ban_user' else 'unban_user' end,
    'profile', p_profile_id::text,
    jsonb_build_object('banned', p_banned, 'reason', left(coalesce(p_reason, ''), 500))
  );
end;
$$;

create or replace function public.admin_set_report_status(p_report_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_status not in ('resolved', 'dismissed') then
    raise exception 'Invalid report status';
  end if;
  update public.reports
  set status = p_status, resolved_at = now(), resolved_by = auth.uid()
  where id = p_report_id and status = 'open';
  if not found then
    raise exception 'Report not found or already handled';
  end if;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    case when p_status = 'resolved' then 'resolve_report' else 'dismiss_report' end,
    'report', p_report_id::text, jsonb_build_object('status', p_status)
  );
end;
$$;

-- A signed-in member reports a post. Duplicate open reports update the reason.
create or replace function public.report_post(p_post_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_reason text := left(coalesce(nullif(trim(p_reason), ''), 'Signalement'), 500);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if public.is_banned() then
    raise exception 'Account is suspended' using errcode = '42501';
  end if;
  if not exists (select 1 from public.posts where id = p_post_id) then
    raise exception 'Post not found';
  end if;
  update public.reports
  set reason = v_reason, created_at = now()
  where post_id = p_post_id and reporter_id = v_uid and status = 'open';
  if not found then
    insert into public.reports (post_id, reporter_id, reason)
    values (p_post_id, v_uid, v_reason);
  end if;
end;
$$;

revoke all on function public.admin_set_post_hidden(uuid, boolean) from public;
revoke all on function public.admin_delete_post(uuid) from public;
revoke all on function public.admin_set_profile_verified(uuid, boolean) from public;
revoke all on function public.admin_set_profile_admin(uuid, boolean) from public;
revoke all on function public.admin_set_profile_banned(uuid, boolean, text) from public;
revoke all on function public.admin_set_report_status(uuid, text) from public;
revoke all on function public.report_post(uuid, text) from public;

grant execute on function public.admin_set_post_hidden(uuid, boolean) to authenticated;
grant execute on function public.admin_delete_post(uuid) to authenticated;
grant execute on function public.admin_set_profile_verified(uuid, boolean) to authenticated;
grant execute on function public.admin_set_profile_admin(uuid, boolean) to authenticated;
grant execute on function public.admin_set_profile_banned(uuid, boolean, text) to authenticated;
grant execute on function public.admin_set_report_status(uuid, text) to authenticated;
grant execute on function public.report_post(uuid, text) to authenticated;
