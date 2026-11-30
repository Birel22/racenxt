-- Personal add-ons to a championship race, for one page only: own schedule items, hidden official sessions, own links.
-- Official sessions are never edited by users; a wrong time is reported to the admin instead.
alter table public.event_overrides
  add column if not exists links jsonb not null default '[]'::jsonb,
  add column if not exists hidden_sessions uuid[] not null default '{}';

create table if not exists public.profile_sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  label text not null check (length(btrim(label)) between 1 and 80),
  local_start timestamp not null,          -- venue local time, like sessions
  duration_min int not null default 60 check (duration_min between 5 and 1440),
  created_at timestamptz not null default now()
);
create index if not exists profile_sessions_profile_event on public.profile_sessions (profile_id, event_id);
create index if not exists profile_sessions_event on public.profile_sessions (event_id);
alter table public.profile_sessions enable row level security;
drop policy if exists psess_read on public.profile_sessions;
create policy psess_read on public.profile_sessions for select to anon, authenticated using (true);
drop policy if exists psess_insert on public.profile_sessions;
create policy psess_insert on public.profile_sessions for insert to authenticated with check ((select private.profile_role(profile_id)) is not null);
drop policy if exists psess_update on public.profile_sessions;
create policy psess_update on public.profile_sessions for update to authenticated using ((select private.profile_role(profile_id)) is not null) with check ((select private.profile_role(profile_id)) is not null);
drop policy if exists psess_delete on public.profile_sessions;
create policy psess_delete on public.profile_sessions for delete to authenticated using ((select private.profile_role(profile_id)) is not null);
grant select on public.profile_sessions to anon, authenticated;
grant insert, update, delete on public.profile_sessions to authenticated;

create or replace view public.profile_session_times with (security_invoker = true) as
 select s.id, s.profile_id, s.event_id, s.label, s.local_start, s.duration_min, v.timezone,
    (s.local_start at time zone v.timezone) as start_utc,
    (s.local_start at time zone v.timezone) + make_interval(mins => s.duration_min) as end_utc
   from public.profile_sessions s
     join public.events e on e.id = s.event_id
     join public.venues v on v.id = e.venue_id;
grant select on public.profile_session_times to anon, authenticated;

-- "Report a wrong time": goes to the admin review queue
create table if not exists public.time_reports (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid(),
  message text not null check (length(btrim(message)) between 2 and 500),
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists time_reports_open on public.time_reports (status, created_at);
alter table public.time_reports enable row level security;
drop policy if exists tr_insert on public.time_reports;
create policy tr_insert on public.time_reports for insert to authenticated with check (user_id = (select auth.uid()) and (profile_id is null or (select private.profile_role(profile_id)) is not null));
drop policy if exists tr_read on public.time_reports;
create policy tr_read on public.time_reports for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists tr_admin on public.time_reports;
create policy tr_admin on public.time_reports for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
grant select, insert on public.time_reports to authenticated;
grant update on public.time_reports to authenticated;
