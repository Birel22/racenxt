-- Rounds the calendar agent knows about but that have no date yet (e.g. "Lédenon, July, TBA").
-- Kept on the championship so the monthly check looks for their dates even when the official pages haven't changed.
alter table public.series add column if not exists undated_rounds jsonb not null default '[]'::jsonb;
