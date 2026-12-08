-- "Your championship is live": when a championship request becomes 'added', the email function tells the athlete.
create or replace function private.request_live_email() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'added' and old.status is distinct from 'added' then
    perform net.http_post(
      url := 'https://cfpbrfqdtgwpxthehpgz.supabase.co/functions/v1/email',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from public.agent_secrets where key = 'cron')),
      body := jsonb_build_object('action', 'championship_live', 'request_id', new.id),
      timeout_milliseconds := 20000);
  end if;
  return new;
end $$;
drop trigger if exists requests_live_email on public.championship_requests;
create trigger requests_live_email after update of status on public.championship_requests for each row execute function private.request_live_email();
