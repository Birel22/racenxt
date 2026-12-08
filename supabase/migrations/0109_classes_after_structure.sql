-- The class structure comes before the calendar. Which class races at each round:
--  * the calendar agent now asks it round by round when the classes are known ("classes_checked" on the new season):
--    then the separate round-by-round check isn't started again when that season is approved;
--  * the round-by-round check runs again whenever a class structure is approved (classes added or renamed);
--  * it no longer starts after every first timetable check (that was the same check again and again).
create or replace function private.kick_agent()
returns trigger language plpgsql security definer set search_path to '' as $function$
declare sec text := (select value from public.agent_secrets where key = 'cron');
begin
  perform net.http_post(
    url := 'https://cfpbrfqdtgwpxthehpgz.supabase.co/functions/v1/agent',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', sec),
    body := '{"action":"tick"}'::jsonb);
  if tg_table_name = 'proposals'
     and coalesce(new.payload->>'classes_checked', '') <> 'true'
     and (select array_length(classes, 1) from public.series where id = new.series_id) > 1 then
    perform net.http_post(
      url := 'https://cfpbrfqdtgwpxthehpgz.supabase.co/functions/v1/agent',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', sec),
      body := jsonb_build_object('action', 'classes', 'series_id', new.series_id));
  end if;
  return null;
end $function$;

create or replace function private.kick_classes()
returns trigger language plpgsql security definer set search_path to '' as $function$
begin
  if (select array_length(classes, 1) from public.series where id = new.series_id) > 1
     and exists (select 1 from public.events where series_id = new.series_id) then
    perform net.http_post(
      url := 'https://cfpbrfqdtgwpxthehpgz.supabase.co/functions/v1/agent',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from public.agent_secrets where key = 'cron')),
      body := jsonb_build_object('action', 'classes', 'series_id', new.series_id));
  end if;
  return null;
end $function$;

drop trigger if exists kick_after_class_format on public.proposals;
create trigger kick_after_class_format after update of status on public.proposals
  for each row when (new.status = 'approved' and old.status = 'pending' and new.kind = 'class_format')
  execute function private.kick_classes();
