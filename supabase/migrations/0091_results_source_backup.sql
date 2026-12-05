-- "Where results are published" proposals can carry a backup place (usually the official website) with its own test.
-- Approving keeps the recipe and its backup, without the test samples or the repair note.
do $mig$
declare d text;
begin
  select pg_get_functiondef('public.apply_proposal'::regproc) into d;
  if position($x$#- '{backup,sample}'$x$ in d) > 0 then return; end if;
  d := replace(d, $x$results_source = pl - 'sample' - 'repair' where id = pr.series_id;$x$,
                  $x$results_source = (pl - 'sample' - 'repair') #- '{backup,sample}' where id = pr.series_id;$x$);
  execute d;
end $mig$;
