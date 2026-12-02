-- Approve some links of a proposal and reject the others: the left-out links move to their own
-- rejected proposal (with the reason), so the agent never proposes them again.
create or replace function public.reject_links(p_id uuid, p_keys text[], p_reason text default null, p_rule text default null)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare pr public.proposals; rej jsonb := '{}'::jsonb; k text; r text := nullif(btrim(coalesce(p_rule, '')), '');
begin
  if not private.is_admin() then raise exception 'admins only'; end if;
  select * into pr from public.proposals where id = p_id and status = 'pending' for update;
  if pr.id is null then raise exception 'proposal not pending'; end if;
  foreach k in array coalesce(p_keys, '{}') loop
    if pr.payload ? k then rej := rej || jsonb_build_object(k, pr.payload -> k); end if;
  end loop;
  if rej = '{}'::jsonb then return; end if;
  insert into public.proposals (run_id, series_id, event_id, kind, payload, evidence, status, reason, reviewer, reviewed_at, created_at)
  values (pr.run_id, pr.series_id, pr.event_id, pr.kind, rej, pr.evidence, 'rejected', nullif(btrim(coalesce(p_reason, '')), ''), (select auth.uid()), now(), pr.created_at);
  update public.proposals set payload = payload - p_keys where id = p_id;
  -- nothing left: the whole proposal is rejected
  update public.proposals set status = 'rejected', reason = nullif(btrim(coalesce(p_reason, '')), ''), reviewer = (select auth.uid()), reviewed_at = now()
  where id = p_id and payload = '{}'::jsonb;
  if pr.series_id is not null and r is not null then
    insert into public.series_sources (series_id, agent_instructions) values (pr.series_id, '- ' || r)
    on conflict (series_id) do update set agent_instructions = concat_ws(E'\n', nullif(btrim(coalesce(public.series_sources.agent_instructions, '')), ''), '- ' || r);
  end if;
end $function$;
revoke all on function public.reject_links(uuid, text[], text, text) from public, anon;
grant execute on function public.reject_links(uuid, text[], text, text) to authenticated;
