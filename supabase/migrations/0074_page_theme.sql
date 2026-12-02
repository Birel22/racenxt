-- page theme chosen by the athlete: { id, accent, logo } (null = Carbon, orange)
alter table public.profiles add column if not exists theme jsonb;
