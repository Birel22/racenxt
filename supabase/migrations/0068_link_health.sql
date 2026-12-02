-- monthly check that every championship link still opens (no AI): when it was last done for each championship
create table if not exists public.link_health (
  series_id uuid primary key references public.series(id) on delete cascade,
  checked_at timestamptz not null default now(),
  dead jsonb not null default '[]'::jsonb
);
alter table public.link_health enable row level security;
create policy "admins read link health" on public.link_health for select to authenticated using (private.is_admin());
