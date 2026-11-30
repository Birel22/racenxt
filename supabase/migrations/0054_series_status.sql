-- When next season's calendar can't be found, the agent looks into why (renamed, replaced, cancelled, paused) and files
-- a "series_status" note for the admin. Approving a rename renames the championship; anything else is marked as seen.
alter table public.proposals drop constraint if exists proposals_kind_check;
alter table public.proposals add constraint proposals_kind_check check (kind = any (array['new_event','event_change','event_cancelled',
  'timetable','watch_link','new_season','series_links','logo','classes','cars','class_format','series_status']));

create or replace function public.apply_series_status(p_id uuid, p_rename boolean default true)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare pr public.proposals; nm text;
begin
  if not private.is_admin() then raise exception 'admins only'; end if;
  update public.proposals set status = 'approved', reviewer = (select auth.uid()), reviewed_at = now()
  where id = p_id and status = 'pending' and kind = 'series_status' returning * into pr;
  if pr.id is null then raise exception 'proposal not pending'; end if;
  nm := nullif(btrim(coalesce(pr.payload->>'new_name', '')), '');
  if p_rename and pr.payload->>'status' = 'renamed' and nm is not null then
    update public.series set name = nm where id = pr.series_id;
  end if;
end $function$;
revoke execute on function public.apply_series_status(uuid, boolean) from public, anon;
grant execute on function public.apply_series_status(uuid, boolean) to authenticated;
