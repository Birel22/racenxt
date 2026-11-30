-- 1. Other names a championship goes by, for search ("WEC", "GT World Challenge", "Le Mans")
alter table public.series add column if not exists aliases text[] not null default '{}';

-- 2. A user asks for a championship we don't have yet. Status: pending → adding (admin created it, the AI is setting
--    it up) → added (its races are in, it is on the user's page) · or declined (no official page publishing a calendar…)
create table if not exists public.championship_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  profile_id uuid references public.profiles(id) on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 120),
  website_url text not null check (website_url ~* '^https?://[^ ]+\.[^ ]+'),
  notes text check (notes is null or length(notes) <= 500),
  status text not null default 'pending' check (status in ('pending', 'adding', 'added', 'declined')),
  series_id uuid references public.series(id) on delete set null,
  reason text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists championship_requests_status on public.championship_requests (status, created_at);
alter table public.championship_requests enable row level security;
drop policy if exists "own requests" on public.championship_requests;
create policy "own requests" on public.championship_requests for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());
drop policy if exists "ask" on public.championship_requests;
create policy "ask" on public.championship_requests for insert to authenticated with check (
  user_id = (select auth.uid()) and status = 'pending' and series_id is null
  and (profile_id is null or private.profile_role(profile_id) is not null));
drop policy if exists "admin decides" on public.championship_requests;
create policy "admin decides" on public.championship_requests for update to authenticated using (private.is_admin()) with check (private.is_admin());

-- 3. As soon as the new championship's races are in, it goes on the requesting user's page by itself
create or replace function private.request_races_in() returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if new.end_date < current_date then return new; end if;
  for r in select * from public.championship_requests where series_id = new.series_id and status = 'adding' loop
    if r.profile_id is not null and not exists (select 1 from public.entries e where e.profile_id = r.profile_id and e.series_id = new.series_id) then
      insert into public.entries (profile_id, series_id, year) values (r.profile_id, new.series_id, new.year);
    end if;
    update public.championship_requests set status = 'added', decided_at = now() where id = r.id;
  end loop;
  return new;
end $$;
drop trigger if exists events_request_in on public.events;
create trigger events_request_in after insert on public.events for each row execute function private.request_races_in();

-- search names for the championships we have
update public.series set aliases = a.al from (values
  ('FIA World Endurance Championship', array['WEC','World Endurance Championship','Le Mans Hypercar']),
  ('GT World Challenge Europe', array['GTWC','GTWC Europe','GT World Challenge','SRO','Fanatec GT']),
  ('IMSA Championship', array['IMSA WeatherTech','WeatherTech SportsCar Championship','WeatherTech']),
  ('Le Mans 24 Hours', array['24 Hours of Le Mans','24h du Mans','Le Mans','LM24','24h Le Mans']),
  ('European Le Mans Series', array['ELMS']),
  ('Asian Le Mans Series', array['ALMS']),
  ('Michelin Le Mans Cup', array['Le Mans Cup','LMC']),
  ('FIA Formula 2', array['F2','Formula 2']),
  ('FIA F3', array['F3','Formula 3']),
  ('FIA Formula E', array['Formula E','FE']),
  ('Formula 1', array['F1','FIA Formula One','Formula One']),
  ('Moto GP', array['MotoGP']),
  ('European Endurance Prototype Cup', array['EEPC','Ultimate Cup']),
  ('Italian ACI Karting Championship', array['ACI Karting'])
) as a(nm, al) where series.name = a.nm;
