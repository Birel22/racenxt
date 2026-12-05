-- Results watchdog: one status per championship whose results the agent reads.
--   green  = working
--   orange = a session ended a few hours ago (3 h; 8 h for AI-read championships) and still has no result,
--            or the last reading failed
--   red    = it can't be read at all yet (needs the browser), or a repair was tried and found nothing
-- Shown on the admin dashboard ("Needs attention") and in the Championships list. Admins only.
alter table public.check_runs drop constraint if exists check_runs_kind_check;
alter table public.check_runs add constraint check_runs_kind_check check (kind = any (array['monthly','weekly','daily','final','manual','discover','initial','icon','classes','cars','class_format','specs','results','results_repair']));

create or replace function public.results_health()
returns table (series_id uuid, name text, slug text, status text, reason text, missing jsonb, last_ok timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.am_i_admin() or current_user in ('postgres', 'service_role')) then raise exception 'not allowed'; end if;
  return query
  with ser as (
    select s.id, s.name, s.slug, s.results_source rs from series s
    where s.results_source is not null
      and exists (select 1 from entries en join profiles p on p.id = en.profile_id
                  where en.series_id = s.id and en.show_results and p.published
                    and en.year between extract(year from now())::int - 1 and extract(year from now())::int + 1)
  ), miss as (
    select e.series_id, jsonb_agg(jsonb_build_object('event_id', e.id, 'race', e.name, 'session', st.label, 'ended', st.end_utc) order by st.end_utc) m
    from session_times st
    join events e on e.id = st.event_id
    join ser on ser.id = e.series_id
    where e.owner_profile_id is null and st.type in ('practice', 'qualifying', 'race')
      and st.end_utc between now() - interval '72 hours'
                         and now() - case when ser.rs->>'provider' = 'web' then interval '8 hours' else interval '3 hours' end
      and exists (select 1 from entries en join profiles p on p.id = en.profile_id
                  where en.series_id = e.series_id and en.year = e.year and en.show_results and p.published)
      -- a result linked to this session, or one of the same kind within 3 h (karting stages, races without our schedule)
      and not exists (select 1 from results r where r.event_id = e.id and (r.session_id = st.id
                      or (r.session_id is null and r.session_type = st.type and abs(extract(epoch from (r.local_start - st.local_start))) <= 3 * 3600)))
    group by e.series_id
  ), ok as (
    select e.series_id, max(r.checked_at) t from results r join events e on e.id = r.event_id group by e.series_id
  ), err as (
    select distinct on (c.series_id) c.series_id, c.result, c.error from check_runs c
    where c.kind = 'results' and c.ran_at > now() - interval '24 hours' and c.result <> 'running'
    order by c.series_id, c.ran_at desc
  ), rep as (
    select distinct on (c.series_id) c.series_id, c.result, c.summary, c.ran_at from check_runs c
    where c.kind = 'results_repair' order by c.series_id, c.ran_at desc
  )
  select ser.id, ser.name, ser.slug,
    case when ser.rs->>'provider' = 'browser' then 'red'
         when miss.m is not null and rep.result = 'no_change' and rep.ran_at > (miss.m->0->>'ended')::timestamptz then 'red'
         when miss.m is not null or err.result = 'error' then 'orange'
         else 'green' end,
    case when ser.rs->>'provider' = 'browser' then 'Results can only be read in a browser'
         when miss.m is not null and rep.result = 'no_change' and rep.ran_at > (miss.m->0->>'ended')::timestamptz then 'Repair found nothing: ' || coalesce(rep.summary, '')
         when miss.m is not null then jsonb_array_length(miss.m) || ' session' || case when jsonb_array_length(miss.m) > 1 then 's' else '' end || ' without a result'
         when err.result = 'error' then 'Last reading failed: ' || left(coalesce(err.error, ''), 120)
         else 'Working' end,
    miss.m, ok.t
  from ser left join miss on miss.series_id = ser.id left join ok on ok.series_id = ser.id
  left join err on err.series_id = ser.id left join rep on rep.series_id = ser.id;
end $$;
revoke execute on function public.results_health() from public, anon;
grant execute on function public.results_health() to authenticated, service_role;
