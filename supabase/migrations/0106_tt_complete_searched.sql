-- A timetable counts as complete only once the agent has actually looked for it (or a found timetable was approved):
-- races imported with a timetable typed in by hand (start times only, made-up lengths) were never searched.
-- Rally: the stages are the race (a rally has no "race" session).
CREATE OR REPLACE FUNCTION private.tt_complete(p_event uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ev record; ans jsonb; c text; partial boolean;
begin
  select e.id, e.series_id, s.classes, s.class_format into ev
  from public.events e left join public.series s on s.id = e.series_id where e.id = p_event;
  select r.trace->'answer' into ans from public.check_runs r
  where r.event_id = p_event and r.result in ('proposal', 'no_change') order by r.ran_at desc limit 1;
  -- never searched and never approved from a search: not complete, whatever sessions it has
  if ans is null and not exists (select 1 from public.proposals p where p.event_id = p_event and p.kind = 'timetable' and p.status = 'approved') then return false; end if;
  partial := coalesce(ans->>'complete' = 'false' and ans->>'timetable_found' = 'true', false);

  if ev.series_id is not null and coalesce(ev.class_format, 'none') <> 'none' and coalesce(array_length(ev.classes, 1), 0) > 1 then
    foreach c in array ev.classes loop
      if not exists (select 1 from public.sessions where event_id = p_event and type in ('race', 'stage', 'power_stage') and (classes is null or c = any(classes))) then return false; end if;
      if partial and not exists (select 1 from jsonb_array_elements_text(coalesce(ans->'complete_classes', '[]'::jsonb)) x
                                 where upper(regexp_replace(x, '[^A-Za-z0-9]', '', 'g')) = upper(regexp_replace(c, '[^A-Za-z0-9]', '', 'g'))) then return false; end if;
    end loop;
    return true;
  end if;

  return exists (select 1 from public.sessions where event_id = p_event and type in ('race', 'stage', 'power_stage')) and not partial;
end $function$;
