-- Rookie is not a class: a rookie races for the overall, and the rookie position is shown next to it.
alter table public.results add column if not exists pos_rookie int;

-- clean the class lists that had rookie / women's / overall labels in them
update public.series set classes = '{}', class_format = 'none' where slug in ('italian-f4-championship', 'british-f4-championship', 'freca');
