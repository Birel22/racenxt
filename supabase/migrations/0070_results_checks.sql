-- when each session's result was last looked for (sessions without a schedule: the race itself)
create table if not exists public.results_checks (
  key uuid primary key,          -- a session id, or an event id when the race has no schedule in the app
  event_id uuid not null references public.events(id) on delete cascade,
  checked_at timestamptz not null default now()
);
alter table public.results_checks enable row level security;
