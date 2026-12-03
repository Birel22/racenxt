-- A link request remembers the car it was made from (championship + car number shown in the request).
alter table public.page_links add column if not exists entry_id uuid references public.entries(id) on delete set null;
create or replace function public.link_request_car(p_from uuid, p_to uuid, p_entry uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare st text; e uuid; t uuid; d uuid; kf text;
begin
  st := public.link_request(p_from, p_to);
  -- the car must belong to the page asking
  select id into e from public.entries where id = p_entry and profile_id = p_from;
  if e is not null and st = 'pending' then
    select kind into kf from public.profiles where id = p_from;
    if kf = 'team' then t := p_from; d := p_to; else t := p_to; d := p_from; end if;
    update public.page_links set entry_id = e where team_id = t and driver_id = d and requested_by = p_from;
  end if;
  return st;
end $$;
revoke all on function public.link_request_car(uuid, uuid, uuid) from public, anon;
grant execute on function public.link_request_car(uuid, uuid, uuid) to authenticated;
