-- athlete (driver/rider) or team page
alter table public.profiles add column if not exists kind text not null default 'athlete' check (kind in ('athlete','team'));
