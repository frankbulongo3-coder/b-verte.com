-- B-VERTE alerts: admin-pushed public alerts and their protected RPCs.
-- Apply after 0001, 0002 and 0003.

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null default 'Climat',
  priority text not null default 'Info' check (priority in ('Haute', 'Moyenne', 'Info')),
  verified boolean not null default false,
  source text not null default 'Équipe BVERTE',
  location text not null default 'Partout',
  action text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists alerts_created_at_idx on public.alerts (created_at desc);
alter table public.alerts enable row level security;

revoke all on table public.alerts from anon, authenticated;
grant select on table public.alerts to anon, authenticated;

drop policy if exists "alerts public read" on public.alerts;
create policy "alerts public read" on public.alerts
  for select using (true);

create or replace function public.admin_push_alert(
  p_title text,
  p_description text,
  p_category text,
  p_priority text,
  p_verified boolean,
  p_source text,
  p_location text,
  p_action text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_title text := left(coalesce(nullif(trim(p_title), ''), 'Alerte BVERTE'), 200);
  v_description text := left(coalesce(trim(p_description), ''), 4000);
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if v_description = '' then
    raise exception 'Description is required';
  end if;
  if p_priority not in ('Haute', 'Moyenne', 'Info') then
    raise exception 'Invalid priority';
  end if;

  insert into public.alerts (title, description, category, priority, verified, source, location, action, created_by)
  values (
    v_title,
    v_description,
    coalesce(nullif(trim(p_category), ''), 'Climat'),
    p_priority,
    coalesce(p_verified, false),
    coalesce(nullif(trim(p_source), ''), 'Équipe BVERTE'),
    coalesce(nullif(trim(p_location), ''), 'Partout'),
    left(coalesce(trim(p_action), ''), 1000),
    auth.uid()
  )
  returning id into v_id;

  insert into public.admin_audit_log (actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    'push_alert',
    'alert',
    v_id::text,
    jsonb_build_object('title', v_title, 'priority', p_priority, 'verified', coalesce(p_verified, false))
  );
  return v_id;
end;
$$;

create or replace function public.admin_delete_alert(p_alert_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  delete from public.alerts where id = p_alert_id returning title into v_title;
  if not found then
    raise exception 'Alert not found';
  end if;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'delete_alert', 'alert', p_alert_id::text, jsonb_build_object('title', v_title));
end;
$$;

revoke all on function public.admin_push_alert(text, text, text, text, boolean, text, text, text) from public;
revoke all on function public.admin_delete_alert(uuid) from public;
grant execute on function public.admin_push_alert(text, text, text, text, boolean, text, text, text) to authenticated;
grant execute on function public.admin_delete_alert(uuid) to authenticated;

-- Let connected apps receive new alerts immediately when Realtime is enabled.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'alerts'
     ) then
    alter publication supabase_realtime add table public.alerts;
  end if;
end
$$;
