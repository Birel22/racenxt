-- Teams can run several cars in the same championship.
-- An entry is now one car: unique per page, championship, year and car number.
alter table public.entries drop constraint if exists entries_profile_id_series_id_year_key;
create unique index if not exists entries_car_key
  on public.entries (profile_id, series_id, year, coalesce(car_number, ''));

-- Results: one row per page, session and car (car_key = car number for teams, '' for athletes).
alter table public.results add column if not exists car_key text not null default '';
update public.results r set car_key = coalesce(r.car_number, '')
  from public.profiles p where p.id = r.profile_id and p.kind = 'team' and r.car_key = '';
alter table public.results drop constraint if exists results_event_id_profile_id_session_key_key;
alter table public.results add constraint results_event_profile_session_car_key
  unique (event_id, profile_id, session_key, car_key);
