-- Electric vehicles (Formula E GEN4, MotoE…): "electric" as an engine type.
-- For an electric vehicle no displacement is needed; the layout field holds the motor set-up if known (e.g. "dual-motor").
alter table public.vehicles drop constraint if exists vehicles_engine_aspiration_check;
alter table public.vehicles add constraint vehicles_engine_aspiration_check
  check (engine_aspiration in ('naturally aspirated', 'turbo', 'twin-turbo', 'supercharged', 'electric'));

create or replace function private.vehicle_spec_text() returns trigger language plpgsql as $function$
declare n text;
begin
  if new.engine_aspiration = 'electric' then
    n := concat_ws(' ', nullif(btrim(new.engine_maker), ''), nullif(btrim(new.engine_layout), ''), 'electric');
    new.engine := case when n = 'electric' then 'Electric' else n end;
  elsif new.engine_cc is not null or new.engine_layout is not null or new.engine_aspiration is not null then
    new.engine := nullif(concat_ws(' ', nullif(btrim(new.engine_maker), ''),
      case when new.engine_cc >= 1000 and coalesce(new.kind, '') <> 'bike' then to_char(round(new.engine_cc / 1000.0, 1), 'FM990.0') || ' L'
           when new.engine_cc is not null then new.engine_cc || ' cc' end,
      nullif(btrim(new.engine_layout), ''), new.engine_aspiration), '');
  end if;
  if new.power_hp is not null then
    new.power := case when new.power_approx then '≈ ' else '' end || to_char(new.power_hp, 'FM9,999') || ' hp (' || to_char(round(new.power_hp * 0.7457), 'FM9,999') || ' kW)';
  end if;
  if new.gears is not null or nullif(btrim(new.gearbox_detail), '') is not null then
    new.gearbox := concat_ws(' ', case when new.gears is not null then new.gears || '-speed' end, nullif(btrim(new.gearbox_detail), ''));
  end if;
  if new.weight_kg is not null then
    new.weight := to_char(new.weight_kg, 'FM9,999') || ' kg';
  end if;
  new.top_speed := case when new.top_speed_kmh is not null then new.top_speed_kmh || ' km/h' end;
  if new.length_mm is not null and new.width_mm is not null and new.height_mm is not null then
    n := to_char(new.length_mm, 'FM99,999') || ' × ' || to_char(new.width_mm, 'FM99,999') || ' × ' || to_char(new.height_mm, 'FM99,999') || ' mm';
    if new.wheelbase_mm is not null then n := n || ', wheelbase ' || to_char(new.wheelbase_mm, 'FM99,999') || ' mm'; end if;
    new.dimensions := n;
  elsif new.wheelbase_mm is not null and new.kind = 'bike' then
    new.dimensions := 'Wheelbase ' || to_char(new.wheelbase_mm, 'FM99,999') || ' mm';
  end if;
  return new;
end $function$;

-- an electric vehicle doesn't need a displacement or an engine layout
create or replace function private.vehicle_needs_specs(v public.vehicles) returns boolean language sql stable as $function$
  select v.status = 'approved'
     and v.specs_by = 'agent'
     and v.specs_pending is null
     and coalesce(v.category, '') <> 'kart chassis'
     and v.specs_attempts < 3
     and (v.specs_tried_at is null or v.specs_tried_at < now() - interval '7 days')
     and (v.kind is null or v.power_hp is null or v.weight_kg is null
          or (coalesce(v.engine_aspiration, '') <> 'electric' and (v.engine_cc is null or v.engine_layout is null))
          or (v.kind <> 'bike' and (v.engine_aspiration is null or v.drivetrain is null or v.length_mm is null or v.width_mm is null or v.height_mm is null)))
$function$;
