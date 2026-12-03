-- Name search for linking pages: accents ignored, close spellings found (a missing letter).
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create or replace function public.search_pages(p_q text, p_team boolean, p_exclude uuid[] default '{}')
returns table(id uuid, slug text, display_name text, photo_url text)
language sql stable set search_path = '' as $$
  with q as (select lower(extensions.unaccent(trim(coalesce(p_q, ''))))  as t),
  c as (
    select p.id, p.slug, p.display_name, p.photo_url, lower(extensions.unaccent(p.display_name)) as n
    from public.profiles p
    where p.published and (coalesce(p.kind, 'athlete') = 'team') = p_team and not (p.id = any(coalesce(p_exclude, '{}')))
  )
  select c.id, c.slug, c.display_name, c.photo_url from c, q
  where length(q.t) >= 2 and (c.n like '%' || q.t || '%' or extensions.word_similarity(q.t, c.n) > 0.45)
  order by (c.n like '%' || q.t || '%') desc, extensions.word_similarity(q.t, c.n) desc, c.display_name
  limit 5
$$;
grant execute on function public.search_pages(text, boolean, uuid[]) to anon, authenticated;
