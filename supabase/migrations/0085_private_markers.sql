-- Three technical markers leave the public profile:
--   billing_exempt (free account, set by an admin) and is_test (admin's test pages) → profile_admin: the page's own people can read, only admins can change
--   todo_hidden (to-do items the athlete dismissed) → profile_private: only the page's own people
create table if not exists public.profile_admin (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  billing_exempt boolean not null default false,
  is_test boolean not null default false
);
alter table public.profile_admin enable row level security;
drop policy if exists profile_admin_read on public.profile_admin;
create policy profile_admin_read on public.profile_admin for select
  using ((select private.profile_role(profile_id)) is not null or (select private.is_admin()));
drop policy if exists profile_admin_write on public.profile_admin;
create policy profile_admin_write on public.profile_admin for all
  using ((select private.is_admin())) with check ((select private.is_admin()));
insert into public.profile_admin (profile_id, billing_exempt, is_test)
  select id, coalesce(billing_exempt, false), coalesce(is_test, false) from public.profiles where billing_exempt or is_test
  on conflict (profile_id) do update set billing_exempt = excluded.billing_exempt, is_test = excluded.is_test;

alter table public.profile_private add column if not exists todo_hidden text[] not null default '{}';
insert into public.profile_private (profile_id, todo_hidden)
  select id, todo_hidden from public.profiles where coalesce(array_length(todo_hidden, 1), 0) > 0
  on conflict (profile_id) do update set todo_hidden = excluded.todo_hidden;

create or replace function private.profiles_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not private.is_admin() then
    if tg_op = 'INSERT' then new.verified := false; else new.verified := old.verified; end if;
  end if;
  return new;
end $$;

create or replace function public.page_active(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when (select billing_exempt from public.profile_admin where profile_id = p) then true
    when exists (select 1 from public.billing b where b.profile_id = p and b.status in ('active', 'trialing', 'past_due')) then true
    else case coalesce((select value->>'mode' from public.app_settings where key = 'billing'), 'off')
      when 'live' then false
      when 'test' then not exists (select 1 from public.profile_members m join public.admins a on a.user_id = m.user_id where m.profile_id = p)
      else true end
  end
$$;

create or replace function public.test_reset()
returns integer language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not private.is_admin() then raise exception 'admins only'; end if;
  with gone as (
    delete from public.profiles p where exists (select 1 from public.profile_admin a where a.profile_id = p.id and a.is_test)
      and exists (select 1 from public.profile_members m where m.profile_id = p.id and m.user_id = (select auth.uid()))
    returning 1)
  select count(*) into n from gone;
  return n;
end $$;

create or replace function public.admin_users()
returns table(profile_id uuid, slug text, display_name text, published boolean, created_at timestamptz, subscription_status text, plan text, members jsonb, is_test boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.slug, p.display_name, p.published, p.created_at, s.status, s.plan,
         coalesce((select jsonb_agg(jsonb_build_object('email', u.email, 'role', m.role) order by m.role desc)
                   from public.profile_members m join auth.users u on u.id = m.user_id where m.profile_id = p.id), '[]'::jsonb),
         coalesce(a.is_test, false)
  from public.profiles p
  left join public.subscriptions s on s.profile_id = p.id
  left join public.profile_admin a on a.profile_id = p.id
  where private.is_admin()
  order by coalesce(a.is_test, false), p.display_name;
$$;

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
    -- the page's own people also get its private settings (to-do list, free account / test page markers); fans don't (row security)
    'prof', to_jsonb(pr)
            || coalesce((select jsonb_build_object('todo_hidden', pp.todo_hidden) from public.profile_private pp where pp.profile_id = pr.id), '{}'::jsonb)
            || coalesce((select jsonb_build_object('billing_exempt', pa.billing_exempt, 'is_test', pa.is_test) from public.profile_admin pa where pa.profile_id = pr.id), '{}'::jsonb),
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

alter table public.profiles drop column if exists billing_exempt, drop column if exists is_test, drop column if exists todo_hidden;
