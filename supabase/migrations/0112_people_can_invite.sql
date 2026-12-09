-- People, part 2:
-- • the owner chooses, per editor, whether that editor may invite people too (can_invite)
-- • an account with pending invites gets them offered after signing in, even without the link
--   (the email is verified at sign-up, so the email match is what makes it safe)

alter table public.profile_members add column if not exists can_invite boolean not null default false;

create or replace function private.may_invite(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profile_members where profile_id = p and user_id = (select auth.uid()) and (role = 'owner' or can_invite))
    or (select private.is_admin())
$$;

create or replace function public.invite_editor(p uuid, p_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e text := lower(btrim(p_email)); new_id uuid;
begin
  if not (select private.may_invite(p)) then raise exception 'You can''t invite people to this page'; end if;
  if e !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'That email address doesn''t look right'; end if;
  if exists (select 1 from public.profile_members m join auth.users u on u.id = m.user_id where m.profile_id = p and lower(u.email) = e) then
    raise exception 'This person can already edit the page';
  end if;
  insert into public.page_invites (profile_id, email, invited_by) values (p, e, (select auth.uid()))
    on conflict (profile_id, email) do update set token = gen_random_uuid(), created_at = now(), invited_by = excluded.invited_by
    returning id into new_id;
  return new_id;
end $$;

create or replace function public.cancel_invite(i uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.page_invites v where v.id = i and (select private.may_invite(v.profile_id));
end $$;

-- the owner switches "can invite" on or off for an editor
create or replace function public.set_can_invite(p uuid, u uuid, on_ boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select private.profile_role(p)) is distinct from 'owner' and not (select private.is_admin()) then raise exception 'Only the page owner can change this'; end if;
  update public.profile_members set can_invite = on_ where profile_id = p and user_id = u and role = 'editor';
end $$;

drop function if exists public.page_people(uuid);
create function public.page_people(p uuid)
returns table (user_id uuid, email text, name text, role text, is_me boolean, can_invite boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select private.profile_role(p)) is null and not (select private.is_admin()) then return; end if;
  return query
    select m.user_id, u.email::text,
      nullif(btrim(coalesce(u.raw_user_meta_data->>'first_name', '') || ' ' || coalesce(u.raw_user_meta_data->>'last_name', '')), ''),
      m.role, m.user_id = (select auth.uid()), m.can_invite
    from public.profile_members m join auth.users u on u.id = m.user_id
    where m.profile_id = p
    order by m.role = 'owner' desc, m.created_at;
end $$;

-- pending invites for the signed-in account's email (not expired)
create or replace function public.my_invites()
returns table (id uuid, page text, inviter text)
language sql stable security definer set search_path = '' as $$
  select v.id, pr.display_name,
    coalesce(nullif(btrim(coalesce(u.raw_user_meta_data->>'first_name', '') || ' ' || coalesce(u.raw_user_meta_data->>'last_name', '')), ''), u.email::text)
  from public.page_invites v
  join public.profiles pr on pr.id = v.profile_id
  left join auth.users u on u.id = v.invited_by
  where v.email = (select lower(email) from auth.users where id = (select auth.uid()))
    and v.created_at >= now() - interval '14 days'
    and not exists (select 1 from public.profile_members m where m.profile_id = v.profile_id and m.user_id = (select auth.uid()))
  order by v.created_at
$$;

create or replace function public.accept_my_invite(i uuid)
returns table (profile_id uuid, slug text)
language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  select v.token into t from public.page_invites v
    where v.id = i and v.email = (select lower(email) from auth.users where id = (select auth.uid()));
  if t is null then raise exception 'This invite isn''t valid anymore. Ask for a new one.'; end if;
  return query select * from public.accept_invite(t);
end $$;

revoke all on function public.set_can_invite(uuid, uuid, boolean), public.page_people(uuid), public.my_invites(), public.accept_my_invite(uuid) from public, anon;
grant execute on function public.set_can_invite(uuid, uuid, boolean), public.page_people(uuid), public.my_invites(), public.accept_my_invite(uuid) to authenticated;
