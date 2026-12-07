-- Shared cars (endurance): a session of the athlete's car driven by a teammate counts as the athlete's result; who drove it is kept
alter table public.results add column if not exists driven_by text;
