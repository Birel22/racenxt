-- Rally timetable items (0101) were refused by the old list of allowed session types
alter table public.sessions drop constraint sessions_type_check;
alter table public.sessions add constraint sessions_type_check check (type in ('practice', 'qualifying', 'race', 'warmup', 'shakedown', 'stage', 'power_stage', 'other'));
