-- what every AI call costs (written by server functions only; admins can read it)
create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  feature text not null,
  model text not null,
  user_id uuid,
  profile_id uuid,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cost_usd numeric(12,6) not null default 0
);
create index if not exists ai_usage_created_idx on public.ai_usage (created_at desc);
alter table public.ai_usage enable row level security;
drop policy if exists ai_usage_admin_read on public.ai_usage;
create policy ai_usage_admin_read on public.ai_usage for select to authenticated using (private.is_admin());

-- where the athlete is in a photo, worked out once per photo (so a photo is never paid for twice)
create table if not exists public.photo_layouts (
  url text primary key,
  result jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.photo_layouts enable row level security;
