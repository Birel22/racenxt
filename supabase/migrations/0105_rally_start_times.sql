-- Rally: each crew starts a special stage at its own time (cars leave one after another). Once the rally publishes its
-- start order, the athlete's own start time on each stage is kept here (written by the results function), and the
-- fan page shows it instead of the first car's time.
create table if not exists public.start_times (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  start_utc timestamptz not null,
  drive_min integer not null default 15,
  updated_at timestamptz not null default now(),
  primary key (profile_id, session_id)
);
alter table public.start_times enable row level security;
drop policy if exists "start times are public" on public.start_times;
create policy "start times are public" on public.start_times for select using (true);
drop policy if exists "admins manage start times" on public.start_times;
create policy "admins manage start times" on public.start_times for all using (private.is_admin());

-- the fan page's data includes them
do $$
declare d text := pg_get_functiondef('public.page_bundle'::regproc);
begin
  if position('''starts''' in d) > 0 then return; end if;
  d := replace(d, '''results'', coalesce((select jsonb_agg(to_jsonb(r)) from public.results r where r.profile_id = pr.id), ''[]'')',
                  '''results'', coalesce((select jsonb_agg(to_jsonb(r)) from public.results r where r.profile_id = pr.id), ''[]''),
    ''starts'', coalesce((select jsonb_agg(to_jsonb(st)) from public.start_times st where st.profile_id = pr.id), ''[]'')');
  if position('''starts''' in d) = 0 then raise exception 'page_bundle: results line not found'; end if;
  execute d;
end $$;
