-- Rally: a timetable item can be a shakedown, a special stage or the Power Stage (types 'shakedown', 'stage', 'power_stage'),
-- and a stage has a length in km.
alter table public.sessions add column if not exists km numeric;

create or replace view public.session_times as
 SELECT s.id,
    s.event_id,
    s.type,
    s.label,
    s.local_start,
    s.duration_min,
    s.category,
    s.created_at,
    v.timezone,
    (s.local_start AT TIME ZONE v.timezone) AS start_utc,
    (s.local_start AT TIME ZONE v.timezone) + make_interval(mins =>
        CASE
            WHEN s.type = 'race'::text AND s.duration_min = 60 AND COALESCE(h.hours, 0::numeric) > 1::numeric THEN round(h.hours * 60::numeric)::integer
            ELSE s.duration_min
        END) AS end_utc,
    s.classes,
    s.km
   FROM sessions s
     JOIN events e ON e.id = s.event_id
     JOIN venues v ON v.id = e.venue_id
     LEFT JOIN LATERAL ( SELECT COALESCE("substring"(COALESCE(e.duration_label, ''::text), '(?i)(\d+(?:\.\d+)?)\s*(?:hours?|heures|stunden|hrs?|ore|h)\M'::text), "substring"(COALESCE(e.name, ''::text), '(?i)(\d+(?:\.\d+)?)\s*(?:hours?|heures|stunden|hrs?|ore|h)\M'::text))::numeric AS hours) h ON true;

-- approving a timetable (or a new season with timetables) also saves the stage length
do $$
declare d text := pg_get_functiondef('public.apply_proposal'::regproc);
begin
  d := replace(d, 'insert into public.sessions (event_id, type, label, local_start, duration_min, category)',
                  'insert into public.sessions (event_id, type, label, local_start, duration_min, category, km)');
  d := replace(d, 'coalesce((s->>''duration_min'')::int, 60), s->>''category''',
                  'coalesce((s->>''duration_min'')::int, 60), s->>''category'', case when s->>''km'' ~ ''^\d+(\.\d+)?$'' then (s->>''km'')::numeric end');
  if (length(d) - length(replace(d, ', km)', ''))) / 5 <> 2 then raise exception 'apply_proposal: session inserts not found'; end if;
  execute d;
end $$;
