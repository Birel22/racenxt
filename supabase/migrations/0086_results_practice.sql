-- results: practice and warm-up sessions too (to gather data on how well each source works)
alter table public.results drop constraint if exists results_session_type_check;
alter table public.results add constraint results_session_type_check check (session_type = any (array['practice','qualifying','race','warmup']));
