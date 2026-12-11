-- Accepting an invite failed with 'column reference "profile_id" is ambiguous': the function returns a column named
-- profile_id, and its insert's "on conflict (profile_id, user_id)" names the table's column. The table's column is meant.
CREATE OR REPLACE FUNCTION public.accept_invite(t uuid)
 RETURNS TABLE(profile_id uuid, slug text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
#variable_conflict use_column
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
end $function$;
