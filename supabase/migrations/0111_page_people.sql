-- People on a page: the owner invites editors by email.
-- An editor is a normal account that also has access to someone else's page. It can be editor on several pages,
-- and can still create its own pages (each one has its own subscription). Editors can't manage the subscription
-- or the people on the page; they can leave it.
-- Invites are tied to the email they were sent to, and work for 14 days.

create table if not exists public.page_invites (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  token uuid not null unique default gen_random_uuid(),
  invited_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (profile_id, email)
);
alter table public.page_invites enable row level security;
drop policy if exists "page people see invites" on public.page_invites;
create policy "page people see invites" on public.page_invites for select to authenticated
  using ((select private.profile_role(profile_id)) is not null or (select private.is_admin()));
grant select (id, profile_id, email, created_at) on public.page_invites to authenticated;

-- invite (or invite again: a fresh link, 14 more days)
create or replace function public.invite_editor(p uuid, p_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e text := lower(btrim(p_email)); new_id uuid;
begin
  if (select private.profile_role(p)) is distinct from 'owner' and not (select private.is_admin()) then raise exception 'Only the page owner can invite people'; end if;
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
  delete from public.page_invites v where v.id = i
    and ((select private.profile_role(v.profile_id)) = 'owner' or (select private.is_admin()));
end $$;

-- who can edit the page (only for people on the page)
create or replace function public.page_people(p uuid)
returns table (user_id uuid, email text, name text, role text, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select private.profile_role(p)) is null and not (select private.is_admin()) then return; end if;
  return query
    select m.user_id, u.email::text,
      nullif(btrim(coalesce(u.raw_user_meta_data->>'first_name', '') || ' ' || coalesce(u.raw_user_meta_data->>'last_name', '')), ''),
      m.role, m.user_id = (select auth.uid())
    from public.profile_members m join auth.users u on u.id = m.user_id
    where m.profile_id = p
    order by m.role = 'owner' desc, m.created_at;
end $$;

-- the owner removes an editor, or an editor leaves
create or replace function public.remove_editor(p uuid, u uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not ((select private.profile_role(p)) = 'owner' or (select private.is_admin()) or u = (select auth.uid())) then
    raise exception 'Only the page owner can remove people';
  end if;
  delete from public.profile_members where profile_id = p and user_id = u and role = 'editor';
end $$;

-- what the invite link shows before signing in
create or replace function public.invite_info(t uuid)
returns table (email text, page text, inviter text, expired boolean)
language sql stable security definer set search_path = '' as $$
  select v.email, pr.display_name,
    coalesce(nullif(btrim(coalesce(u.raw_user_meta_data->>'first_name', '') || ' ' || coalesce(u.raw_user_meta_data->>'last_name', '')), ''), u.email::text),
    v.created_at < now() - interval '14 days'
  from public.page_invites v
  join public.profiles pr on pr.id = v.profile_id
  left join auth.users u on u.id = v.invited_by
  where v.token = t
$$;

-- accept: the signed-in account must use the email the invite was sent to
create or replace function public.accept_invite(t uuid)
returns table (profile_id uuid, slug text)
language plpgsql security definer set search_path = '' as $$
declare v record; me text;
begin
  if (select auth.uid()) is null then raise exception 'Sign in first'; end if;
  select * into v from public.page_invites where token = t;
  if v is null then raise exception 'This invite isn''t valid anymore. Ask for a new one.'; end if;
  if v.created_at < now() - interval '14 days' then raise exception 'This invite has expired. Ask for a new one.'; end if;
  select lower(email) into me from auth.users where id = (select auth.uid());
  if me is distinct from v.email then raise exception 'This invite was sent to %. Sign in with that email to accept it.', v.email; end if;
  insert into public.profile_members (profile_id, user_id, role) values (v.profile_id, (select auth.uid()), 'editor')
    on conflict (profile_id, user_id) do nothing;
  delete from public.page_invites where id = v.id;
  return query select pr.id, pr.slug from public.profiles pr where pr.id = v.profile_id;
end $$;

revoke all on function public.invite_editor(uuid, text), public.cancel_invite(uuid), public.page_people(uuid),
  public.remove_editor(uuid, uuid), public.accept_invite(uuid), public.invite_info(uuid) from public, anon;
grant execute on function public.invite_editor(uuid, text), public.cancel_invite(uuid), public.page_people(uuid),
  public.remove_editor(uuid, uuid), public.accept_invite(uuid), public.invite_info(uuid) to authenticated;
grant execute on function public.invite_info(uuid) to anon;

-- each new invite (or a new link) is emailed
create or replace function private.invite_email() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://cfpbrfqdtgwpxthehpgz.supabase.co/functions/v1/email',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from public.agent_secrets where key = 'cron')),
    body := jsonb_build_object('action', 'invite', 'invite_id', new.id),
    timeout_milliseconds := 20000);
  return new;
end $$;
drop trigger if exists page_invites_email on public.page_invites;
create trigger page_invites_email after insert or update of token on public.page_invites for each row execute function private.invite_email();
