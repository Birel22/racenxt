-- Who looks up a library car's specs, chosen by an admin: 'agent' (the paid spec agent, API key) or 'claude'
-- (left for Louis to ask Claude in chat, on his Claude plan). Nothing is looked up until someone chooses 'agent'.
alter table public.vehicles add column if not exists specs_by text check (specs_by in ('agent', 'claude'));

create or replace function private.vehicle_needs_specs(v public.vehicles) returns boolean language sql stable as $$
  select v.status = 'approved'
     and v.specs_by = 'agent'
     and v.specs_pending is null
     and coalesce(v.category, '') <> 'kart chassis'
     and v.specs_attempts < 3
     and (v.specs_tried_at is null or v.specs_tried_at < now() - interval '7 days')
     and (v.engine_cc is null or v.engine_layout is null or v.engine_aspiration is null or v.power_hp is null or v.drivetrain is null
          or v.weight_kg is null or v.length_mm is null or v.width_mm is null or v.height_mm is null or v.kind is null)
$$;

-- choosing the agent starts the look-up straight away
drop trigger if exists vehicles_specs_upd on public.vehicles;
create trigger vehicles_specs_upd after update of status, suggested, specs_by on public.vehicles
  for each row when (old.status is distinct from new.status or old.suggested is distinct from new.suggested or old.specs_by is distinct from new.specs_by)
  execute function private.specs_kick_row();
