-- "Where results are published" proposals now carry a test result (sample) and, for repairs, a note.
-- Approving saves only the recipe itself on the championship, not the sample or the note.
do $mig$
declare d text;
begin
  select pg_get_functiondef('public.apply_proposal'::regproc) into d;
  if position($x$results_source = pl - 'sample'$x$ in d) > 0 then return; end if;
  d := replace(d, $x$update public.series set results_source = pl where id = pr.series_id;$x$,
                  $x$update public.series set results_source = pl - 'sample' - 'repair' where id = pr.series_id;$x$);
  execute d;
end $mig$;
