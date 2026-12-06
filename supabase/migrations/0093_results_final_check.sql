-- results: one last check of every race weekend 24 h after its last session (catches post-race penalties and disqualifications)
alter table public.events add column if not exists results_final_at timestamptz;
