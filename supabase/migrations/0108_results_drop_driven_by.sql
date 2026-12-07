-- Results go by car number (a shared car's result is every driver's): who drove a session isn't kept
alter table public.results drop column if exists driven_by;
