-- A race whose length isn't known yet is stored with the default 60 minutes. For its end time, use the race length
-- the weekend states ("24h", "6 Hours", "24 Hours of Le Mans") instead, so nothing reads results mid-race and fans see
-- the right "ends around". Nothing is stored: once the schedule check finds the official timetable with real end times
-- (proposed in the Review queue, as today), the real length is saved and used.
create or replace view public.session_times with (security_invoker = true) as
select s.id,
    s.event_id,
    s.type,
    s.label,
    s.local_start,
    s.duration_min,
    s.category,
    s.created_at,
    v.timezone,
    (s.local_start at time zone v.timezone) as start_utc,
    ((s.local_start at time zone v.timezone) + make_interval(mins => case
        when s.type = 'race' and s.duration_min = 60 and coalesce(h.hours, 0) > 1 then round(h.hours * 60)::int
        else s.duration_min end)) as end_utc,
    s.classes
from sessions s
join events e on e.id = s.event_id
join venues v on v.id = e.venue_id
left join lateral (select coalesce(
    substring(coalesce(e.duration_label, '') from '(?i)(\d+(?:\.\d+)?)\s*(?:hours?|heures|stunden|hrs?|ore|h)\M'),
    substring(coalesce(e.name, '') from '(?i)(\d+(?:\.\d+)?)\s*(?:hours?|heures|stunden|hrs?|ore|h)\M'))::numeric as hours) h on true;
