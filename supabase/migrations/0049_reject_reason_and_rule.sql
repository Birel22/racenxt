-- Rejecting (decided 30 Nov 2026): two separate, optional answers.
--   p_reason: why this proposal is wrong. Kept with the proposal only (the agent never proposes the same thing again).
--   p_rule:   a lasting rule for this championship, written for the agent. Only this is added to its instructions.
drop function if exists public.reject_proposal(uuid, text);
create or replace function public.reject_proposal(p_id uuid, p_reason text default null, p_rule text default null)
 returns void language plpgsql security definer set search_path to ''
as $function$
declare pr public.proposals; r text := nullif(btrim(coalesce(p_rule, '')), '');
begin
  if not private.is_admin() then raise exception 'admins only'; end if;
  update public.proposals set status = 'rejected', reason = nullif(btrim(coalesce(p_reason, '')), ''), reviewer = (select auth.uid()), reviewed_at = now()
  where id = p_id and status = 'pending' returning * into pr;
  if pr.id is null then raise exception 'proposal not pending'; end if;
  if pr.series_id is not null and r is not null then
    insert into public.series_sources (series_id, agent_instructions) values (pr.series_id, '- ' || r)
    on conflict (series_id) do update set agent_instructions = concat_ws(E'\n', nullif(btrim(coalesce(public.series_sources.agent_instructions, ''), E' \n'), ''), '- ' || r);
  end if;
end $function$;
grant execute on function public.reject_proposal(uuid, text, text) to authenticated;
