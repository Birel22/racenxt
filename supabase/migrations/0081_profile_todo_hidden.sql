-- "Finish your page" items a page chose to hide ("Not needed"), e.g. 'logo', 'partners', 'carphoto:<entry id>'.
alter table public.profiles add column if not exists todo_hidden text[] not null default '{}';
