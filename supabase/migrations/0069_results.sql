-- Results: where each championship publishes its results, and each athlete's qualifying and race results.
alter table public.series add column if not exists results_source jsonb;   -- e.g. {"provider":"alkamel","client":"elms","folder":"European Le Mans Series"}

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid references public.sessions(id) on delete set null,
  session_key text not null,            -- the timing company's session folder, e.g. 202605301610_Race
  session_type text not null check (session_type in ('qualifying','race')),
  session_label text,
  local_start timestamp,
  car_number text,
  class_name text,
  pos_class int,
  pos_overall int,
  status text not null default 'classified',   -- classified · dnf · dns · dsq · nc
  official boolean not null default false,
  source_url text,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (event_id, profile_id, session_key)
);
create index if not exists results_profile_idx on public.results(profile_id);
alter table public.results enable row level security;
create policy "results are public" on public.results for select to anon, authenticated using (true);
create policy "admins manage results" on public.results for all to authenticated using (private.is_admin()) with check (private.is_admin());

alter table public.proposals drop constraint if exists proposals_kind_check;
alter table public.proposals add constraint proposals_kind_check check (kind = any (array['new_event','event_change','event_cancelled','timetable','watch_link','new_season','series_links','logo','classes','cars','class_format','series_status','result','results_source']));
alter table public.check_runs drop constraint if exists check_runs_kind_check;
alter table public.check_runs add constraint check_runs_kind_check check (kind = any (array['monthly','weekly','daily','final','manual','discover','initial','icon','classes','cars','class_format','specs','results']));

-- approving a "where results are published" or a "result" proposal
do $$
declare d text := pg_get_functiondef('public.apply_proposal(uuid,jsonb)'::regprocedure);
begin
  if position('''results_source''' in d) > 0 then return; end if;
  d := replace(d, $x$  elsif pr.kind = 'logo' then$x$, $x$  elsif pr.kind = 'results_source' then
    update public.series set results_source = pl where id = pr.series_id;
  elsif pr.kind = 'result' then
    insert into public.results (event_id, profile_id, session_id, session_key, session_type, session_label, local_start, car_number, class_name, pos_class, pos_overall, status, official, source_url, checked_at)
    values (pr.event_id, (pl->>'profile_id')::uuid, nullif(pl->>'session_id','')::uuid, pl->>'session_key', pl->>'session_type', pl->>'session_label', nullif(pl->>'local_start','')::timestamp,
            pl->>'car_number', pl->>'class_name', nullif(pl->>'pos_class','')::int, nullif(pl->>'pos_overall','')::int, coalesce(pl->>'status','classified'), coalesce((pl->>'official')::boolean, false), pl->>'source_url', now())
    on conflict (event_id, profile_id, session_key) do update set session_id = excluded.session_id, session_label = excluded.session_label, car_number = excluded.car_number, class_name = excluded.class_name,
      pos_class = excluded.pos_class, pos_overall = excluded.pos_overall, status = excluded.status, official = excluded.official, source_url = excluded.source_url, checked_at = now();
  elsif pr.kind = 'logo' then$x$);
  execute d;
end $$;
