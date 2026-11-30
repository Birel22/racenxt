-- The spec agent only looks up cars in the library (approved by an admin), never a car a user has just added or suggested:
-- nobody can run up AI costs by adding cars. Approving a suggested car starts its look-up.
create or replace function private.vehicle_needs_specs(v public.vehicles) returns boolean language sql stable as $$
  select v.status = 'approved'
     and v.specs_pending is null
     and coalesce(v.category, '') <> 'kart chassis'
     and v.specs_attempts < 3
     and (v.specs_tried_at is null or v.specs_tried_at < now() - interval '7 days')
     and (v.engine_cc is null or v.engine_layout is null or v.engine_aspiration is null or v.power_hp is null or v.drivetrain is null
          or v.weight_kg is null or v.length_mm is null or v.width_mm is null or v.height_mm is null or v.kind is null)
$$;
