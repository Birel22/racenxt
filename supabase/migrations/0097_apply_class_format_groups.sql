-- Class-format proposals can carry the classes inside each group ({"Motos": ["CFS-1", …]}): saved with the format.
create or replace function public.apply_class_format(p_id uuid, p_payload jsonb default null)
returns void language plpgsql security definer set search_path = '' as $function$
declare pr public.proposals; pl jsonb; f text;
begin
  if not private.is_admin() then raise exception 'admins only'; end if;
  select * into pr from public.proposals where id = p_id for update;
  if pr.id is null or pr.status <> 'pending' or pr.kind <> 'class_format' then raise exception 'proposal not pending'; end if;
  pl := coalesce(p_payload, pr.payload);
  f := coalesce(nullif(pl->>'class_format', ''), 'none');
  if f not in ('none', 'shared', 'separate') then raise exception 'unknown class format'; end if;
  update public.series set
    class_format = f,
    classes = case when f = 'none' then null else coalesce(private.jtext(pl->'classes'), classes) end,
    class_groups = case when f <> 'separate' then null
                        when jsonb_typeof(pl->'groups') = 'object' then nullif(pl->'groups', '{}'::jsonb)
                        else class_groups end
  where id = pr.series_id;
  update public.proposals set status = 'approved', payload = pl, reviewer = (select auth.uid()), reviewed_at = now() where id = p_id;
end $function$;
