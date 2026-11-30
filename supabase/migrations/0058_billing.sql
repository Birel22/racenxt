-- Stripe billing (test mode first). One subscription per athlete page.
create table if not exists public.billing (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  status text,                     -- Stripe subscription status: trialing, active, past_due, canceled, incomplete…
  trial_end timestamptz,
  current_period_end timestamptz,
  cancel_at timestamptz,
  commitment_end timestamptz,      -- 12 months after the start: cancelling before only takes effect then
  request_id uuid,                 -- the championship request the free trial waits for
  updated_at timestamptz not null default now()
);
alter table public.billing enable row level security;
drop policy if exists "own billing" on public.billing;
create policy "own billing" on public.billing for select to authenticated using (private.profile_role(profile_id) is not null or private.is_admin());
grant select on public.billing to authenticated;

-- off · test (only admins see it) · live (everyone)
insert into public.app_settings (key, value) values ('billing', '{"mode":"test"}') on conflict (key) do nothing;
create or replace function public.billing_on() returns boolean language sql stable security definer set search_path = '' as $$
  select case coalesce((select value->>'mode' from public.app_settings where key = 'billing'), 'off')
    when 'live' then true when 'test' then private.is_admin() else false end
$$;
grant execute on function public.billing_on() to authenticated, anon;

-- a request is decided: added → the trial ends and the first payment is taken; declined → the trial is cancelled, never charged
create or replace function private.request_billing() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status and new.status in ('added', 'declined') and new.profile_id is not null then
    perform net.http_post(
      url := 'https://cfpbrfqdtgwpxthehpgz.supabase.co/functions/v1/billing',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from public.agent_secrets where key = 'cron')),
      body := jsonb_build_object('action', case when new.status = 'added' then 'end_trial' else 'cancel_trial' end, 'profile_id', new.profile_id, 'request_id', new.id),
      timeout_milliseconds := 20000);
  end if;
  return new;
end $$;
drop trigger if exists requests_billing on public.championship_requests;
create trigger requests_billing after update of status on public.championship_requests for each row execute function private.request_billing();
