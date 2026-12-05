-- Seasons that run across two calendar years (e.g. Asian Le Mans Series 2026-2027: November to February).
-- A season is stored under its last year (events.year / entries.year = 2027) and shown as "2026-2027".
-- The calendar agent sets this from the official season name.
alter table public.series add column if not exists split_season boolean not null default false;
update public.series set split_season = true where slug = 'alms';
