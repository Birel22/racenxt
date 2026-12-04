-- Date of birth is private: it moves out of profiles (which fans can read) into profile_private,
-- readable only by the page's own people. Fans only ever see the age, and only if show_age is on.
create table if not exists public.profile_private (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  birth_date date check (birth_date is null or (birth_date > '1900-01-01' and birth_date < '2100-01-01')),
  updated_at timestamptz not null default now()
);
alter table public.profile_private enable row level security;
create policy profile_private_own on public.profile_private for all
  using ((select private.profile_role(profile_id)) is not null or (select private.is_admin()))
  with check ((select private.profile_role(profile_id)) is not null or (select private.is_admin()));
insert into public.profile_private (profile_id, birth_date)
  select id, birth_date from public.profiles where birth_date is not null
  on conflict (profile_id) do update set birth_date = excluded.birth_date;
alter table public.profiles drop column if exists birth_date;
alter table public.profiles add column if not exists show_age boolean not null default true;

-- The small card fans see when they tap a connected driver or team: name, flag, age, this season, next race, last result.
create or replace function public.page_card(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare pr public.profiles; yr int; bd date; out jsonb;
begin
  select * into pr from public.profiles where slug = p_slug and published;
  if pr.id is null then return null; end if;
  select birth_date into bd from public.profile_private where profile_id = pr.id;
  select max(year) into yr from public.entries where profile_id = pr.id and year <= extract(year from now())::int + 1;
  out := jsonb_build_object(
    'slug', pr.slug, 'kind', pr.kind, 'display_name', pr.display_name, 'first_name', pr.first_name, 'last_name', pr.last_name,
    'verified', pr.verified, 'photo_url', coalesce(pr.hero_url, pr.photo_url), 'photo_pos', pr.photo_pos, 'logo_url', pr.logo_url,
    'nationality', pr.nationality, 'founded_year', pr.founded_year, 'socials', pr.socials,
    'age', case when pr.show_age and bd is not null then extract(year from age(current_date, bd))::int end,
    'season', yr,
    'entries', coalesce((select jsonb_agg(jsonb_build_object('series', s.name, 'logo', s.logo_url, 'number', e.car_number, 'team', e.team, 'class', e.category) order by s.name, e.car_number)
                 from public.entries e join public.series s on s.id = e.series_id where e.profile_id = pr.id and e.year = yr), '[]'),
    'drivers', coalesce((select jsonb_agg(jsonb_build_object('slug', d.slug, 'name', d.display_name, 'nationality', d.nationality) order by d.display_name)
                 from public.page_links l join public.profiles d on d.id = l.driver_id where l.team_id = pr.id and l.status = 'approved' and d.published), '[]'),
    'teams', coalesce((select jsonb_agg(jsonb_build_object('slug', t.slug, 'name', t.display_name) order by t.display_name)
                 from public.page_links l join public.profiles t on t.id = l.team_id where l.driver_id = pr.id and l.status = 'approved' and t.published), '[]'),
    'next', (select jsonb_build_object('name', x.name, 'start', x.start_date, 'end', x.end_date, 'series', s.name)
               from public.events x join public.series s on s.id = x.series_id
              where (x.owner_profile_id is null or x.owner_profile_id = pr.id)
                and exists (select 1 from public.entries e where e.profile_id = pr.id and e.series_id = x.series_id and e.year = x.year)
                and coalesce(x.end_date, x.start_date) >= current_date
              order by x.start_date limit 1),
    'last', (select jsonb_build_object('event', ev.name, 'session', r.session_label, 'pos', coalesce(r.pos_class, r.pos_overall), 'class', r.class_name, 'status', r.status)
               from public.results r join public.events ev on ev.id = r.event_id
              where r.profile_id = pr.id and r.session_type = 'race' and coalesce(r.pos_class, r.pos_overall) is not null
              order by r.local_start desc nulls last limit 1)
  );
  return out;
end $$;
grant execute on function public.page_card(text) to anon, authenticated;
