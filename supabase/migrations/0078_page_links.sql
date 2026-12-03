-- Team ↔ driver page links. One side asks, the other side approves; fans only see approved links.
create table if not exists public.page_links (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.profiles(id) on delete cascade,
  driver_id uuid not null references public.profiles(id) on delete cascade,
  requested_by uuid not null references public.profiles(id) on delete cascade,   -- the page that asked (team_id or driver_id)
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (team_id, driver_id)
);
create index if not exists page_links_driver_idx on public.page_links (driver_id);
alter table public.page_links enable row level security;

create policy page_links_read on public.page_links for select using (
  (status = 'approved' and (select private.is_published(team_id)) and (select private.is_published(driver_id)))
  or (select private.profile_role(team_id)) is not null
  or (select private.profile_role(driver_id)) is not null
  or (select private.is_admin())
);
-- no direct writes: the functions below check who may do what
revoke insert, update, delete on public.page_links from anon, authenticated;

-- ask to link two pages (p_from: your page, p_to: the other page; one team, one driver)
create or replace function public.link_request(p_from uuid, p_to uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare kf text; kt text; t uuid; d uuid; cur public.page_links;
begin
  if (select private.profile_role(p_from)) is null then raise exception 'not your page'; end if;
  select kind into kf from public.profiles where id = p_from;
  select kind into kt from public.profiles where id = p_to and published;
  if kt is null then raise exception 'page not found'; end if;
  if (kf = 'team') = (kt = 'team') then raise exception 'a link is between a team and a driver'; end if;
  if kf = 'team' then t := p_from; d := p_to; else t := p_to; d := p_from; end if;
  select * into cur from public.page_links where team_id = t and driver_id = d;
  if cur.id is null then
    insert into public.page_links (team_id, driver_id, requested_by) values (t, d, p_from);
    return 'pending';
  end if;
  if cur.status = 'approved' then return 'approved'; end if;
  -- the other side had already asked: asking back approves it
  if cur.requested_by <> p_from then
    update public.page_links set status = 'approved', decided_at = now() where id = cur.id;
    return 'approved';
  end if;
  if cur.status = 'declined' then return 'declined'; end if;   -- no asking again after a no
  return 'pending';
end $$;

-- approve or decline a request made to your page
create or replace function public.link_answer(p_link uuid, p_ok boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare cur public.page_links; mine uuid;
begin
  select * into cur from public.page_links where id = p_link;
  if cur.id is null then raise exception 'not found'; end if;
  mine := case when cur.requested_by = cur.team_id then cur.driver_id else cur.team_id end;
  if (select private.profile_role(mine)) is null and not (select private.is_admin()) then raise exception 'not your request'; end if;
  update public.page_links set status = case when p_ok then 'approved' else 'declined' end, decided_at = now() where id = p_link;
  return case when p_ok then 'approved' else 'declined' end;
end $$;

-- remove a link (either page can, at any time)
create or replace function public.link_remove(p_link uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare cur public.page_links;
begin
  select * into cur from public.page_links where id = p_link;
  if cur.id is null then return; end if;
  if (select private.profile_role(cur.team_id)) is null and (select private.profile_role(cur.driver_id)) is null and not (select private.is_admin()) then raise exception 'not your link'; end if;
  delete from public.page_links where id = p_link;
end $$;

revoke all on function public.link_request(uuid, uuid), public.link_answer(uuid, boolean), public.link_remove(uuid) from public, anon;
grant execute on function public.link_request(uuid, uuid), public.link_answer(uuid, boolean), public.link_remove(uuid) to authenticated;
grant select on public.page_links to anon, authenticated;
