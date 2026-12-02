-- Each championship entry: show results on the athlete's page or not (on by default)
alter table public.entries add column if not exists show_results boolean not null default true;
-- results switched back on: the results agent fills in this season's races for that championship
create table if not exists public.results_refill (
  entry_id uuid primary key references public.entries(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.results_refill enable row level security;
create or replace function private.results_refill_on()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.show_results and not coalesce(old.show_results, false) then
    insert into public.results_refill (entry_id) values (new.id) on conflict (entry_id) do update set created_at = now();
  end if;
  return new;
end $$;
drop trigger if exists entries_results_refill on public.entries;
create trigger entries_results_refill after update of show_results on public.entries for each row execute function private.results_refill_on();
