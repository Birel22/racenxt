-- A team car can be saved without a number (it then has no results); two cars can't share a number.
drop index if exists public.entries_car_key;
create unique index entries_car_key on public.entries (profile_id, series_id, year, car_number)
  where car_number is not null and car_number <> '';
