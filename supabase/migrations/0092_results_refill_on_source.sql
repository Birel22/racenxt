-- When a championship's results place is set or changes (a proposal approved), the results agent goes back over the
-- season's past rounds for every athlete already in it (same as when an athlete adds the championship).
create or replace function private.results_refill_on_source()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.results_source is not null and (old.results_source is null or old.results_source is distinct from new.results_source) then
    insert into public.results_refill (entry_id)
    select e.id from public.entries e where e.series_id = new.id and e.show_results
    on conflict (entry_id) do update set created_at = now();
  end if;
  return new;
end $$;
drop trigger if exists series_results_refill on public.series;
create trigger series_results_refill after update of results_source on public.series
  for each row execute function private.results_refill_on_source();
