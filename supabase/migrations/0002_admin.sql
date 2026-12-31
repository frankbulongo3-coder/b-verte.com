-- B-VERTE admin + moderation support.
-- Apply after 0001_create_bverte_schema.sql (Supabase SQL editor or CLI).
--
-- After applying, promote your first administrator (run as the postgres role,
-- which bypasses the guard trigger because auth.uid() is null there):
--   update public.profiles
--   set is_admin = true
--   where id = (select id from auth.users where email = 'you@example.com');

alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists verified boolean not null default false;
alter table public.posts add column if not exists hidden boolean not null default false;

-- Security-definer helper used by the RLS policies below.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_admin
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

-- Hidden posts disappear from the public feed but stay readable to admins.
drop policy if exists "posts public read" on public.posts;
create policy "posts public read" on public.posts
  for select using ((not hidden) or public.is_admin());

drop policy if exists "posts admin update" on public.posts;
create policy "posts admin update" on public.posts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "posts admin delete" on public.posts;
create policy "posts admin delete" on public.posts
  for delete to authenticated using (public.is_admin());

drop policy if exists "profiles admin update" on public.profiles;
create policy "profiles admin update" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Keep non-admins from granting themselves admin/verified flags.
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
    else
      if new.is_admin is distinct from old.is_admin then
        raise exception 'Only administrators can change is_admin';
      end if;
      if new.verified is distinct from old.verified then
        raise exception 'Only administrators can change verified';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_admin_fields on public.profiles;
create trigger guard_profile_admin_fields
  before insert or update on public.profiles
  for each row execute function public.guard_profile_admin_fields();

-- Keep non-admins from publishing hidden posts or toggling the hidden flag.
create or replace function public.guard_post_hidden()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.hidden := false;
    elsif new.hidden is distinct from old.hidden then
      raise exception 'Only administrators can change hidden';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_post_hidden on public.posts;
create trigger guard_post_hidden
  before insert or update on public.posts
  for each row execute function public.guard_post_hidden();
