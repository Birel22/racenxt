-- Cars searches run one at a time: a search asked while another runs waits as "queued", then starts by itself.
alter table public.check_runs drop constraint if exists check_runs_result_check;
alter table public.check_runs add constraint check_runs_result_check check (result = any (array['running','queued','no_change','proposal','error','skipped_unchanged']));
update public.check_runs set result = 'error', error = 'stopped', finished_at = now() where kind = 'cars' and result = 'running' and ran_at < now() - interval '30 minutes';
