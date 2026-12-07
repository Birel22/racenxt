-- Rally results: one result per special stage (and the Power Stage). pos_class / pos_overall = the position on the stage;
-- pos_after = the athlete's position in their class in the rally classification after that stage.
alter table public.results add column if not exists pos_after integer;
alter table public.results drop constraint if exists results_session_type_check;
alter table public.results add constraint results_session_type_check check (session_type = any (array['practice','qualifying','race','warmup','stage','power_stage']));
