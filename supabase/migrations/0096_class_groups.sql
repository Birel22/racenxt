-- Two levels of classes (e.g. Championnat de France des Sables, karting with Under 18 / Masters inside KZ2):
--   groups = series.classes with class_format 'separate': each group has its own sessions (sessions.classes = the group);
--   classes inside a group race together, with their own classification: series.class_groups = {"Motos": ["CFS-1", …]}.
-- An athlete's entry: category = their group, subclass = their class inside it (their position is in that class).
alter table public.series add column if not exists class_groups jsonb;
alter table public.entries add column if not exists subclass text;
comment on column public.series.class_groups is 'Classes inside each group (group name -> class names). Groups race separately; the classes inside a group race together.';
comment on column public.entries.subclass is 'The athlete''s class inside their group (entries.category).';
