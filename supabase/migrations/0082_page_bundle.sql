-- Everything a page needs, in one request (was 5 rounds one after another).
-- Runs with the visitor's own rights (security invoker): exactly what the separate requests returned.
create or replace function public.page_bundle(p_slug text)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare pr public.profiles; ev_ids uuid[]; out jsonb;
begin
  select * into pr from public.profiles where slug = p_slug;
  if pr.id is null then return null; end if;
  select coalesce(array_agg(x.id), '{}') into ev_ids from public.events x
   where x.owner_profile_id = pr.id
      or exists (select 1 from public.entries e where e.profile_id = pr.id and e.series_id = x.series_id and e.year = x.year);
  out := jsonb_build_object(
    'prof', to_jsonb(pr),
    'active', public.page_active(pr.id),
    'entries', coalesce((select jsonb_agg(to_jsonb(e) || jsonb_build_object('series', to_jsonb(s), 'vehicles', to_jsonb(v)))
                 from public.entries e left join public.series s on s.id = e.series_id left join public.vehicles v on v.id = e.vehicle_id
                 where e.profile_id = pr.id), '[]'),
    'links', coalesce((select jsonb_agg(jsonb_build_object(
                   'team', (select jsonb_build_object('slug', t.slug, 'display_name', t.display_name, 'published', t.published) from public.profiles t where t.id = l.team_id),
                   'driver', (select jsonb_build_object('slug', d.slug, 'display_name', d.display_name, 'published', d.published) from public.profiles d where d.id = l.driver_id)))
                 from public.page_links l where l.status = 'approved' and (l.team_id = pr.id or l.driver_id = pr.id)), '[]'),
    'overrides', coalesce((select jsonb_agg(to_jsonb(o)) from public.event_overrides o where o.profile_id = pr.id), '[]'),
    'sponsors', coalesce((select jsonb_agg(to_jsonb(sp) order by sp.sort) from public.sponsors sp where sp.profile_id = pr.id), '[]'),
    'events', coalesce((select jsonb_agg(to_jsonb(x) || jsonb_build_object('venues', to_jsonb(vn), 'vehicles', to_jsonb(vh)) order by x.start_date)
                 from public.events x left join public.venues vn on vn.id = x.venue_id left join public.vehicles vh on vh.id = x.vehicle_id
                 where x.id = any(ev_ids)), '[]'),
    'sessions', coalesce((select jsonb_agg(to_jsonb(st) order by st.local_start) from public.session_times st where st.event_id = any(ev_ids)), '[]'),
    'mine', coalesce((select jsonb_agg(to_jsonb(m)) from public.profile_session_times m where m.profile_id = pr.id), '[]'),
    'results', coalesce((select jsonb_agg(to_jsonb(r)) from public.results r where r.profile_id = pr.id), '[]')
  );
  return out;
end $$;
grant execute on function public.page_bundle(text) to anon, authenticated;
