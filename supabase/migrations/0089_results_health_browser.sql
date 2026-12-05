-- Watchdog: a championship read with the browser is red only until the browser has read its first result.
do $mig$
declare d text;
begin
  select pg_get_functiondef('public.results_health'::regproc) into d;
  if position($x$'browser' and ok.t is null$x$ in d) > 0 then return; end if;
  d := replace(d, $x$when ser.rs->>'provider' = 'browser' then 'red'$x$, $x$when ser.rs->>'provider' = 'browser' and ok.t is null then 'red'$x$);
  d := replace(d, $x$when ser.rs->>'provider' = 'browser' then 'Results can only be read in a browser'$x$, $x$when ser.rs->>'provider' = 'browser' and ok.t is null then 'Results can only be read in a browser (not working yet)'$x$);
  execute d;
end $mig$;
