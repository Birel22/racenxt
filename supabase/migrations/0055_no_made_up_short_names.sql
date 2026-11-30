-- A championship's short name is only what the admin types (F1, WEC, IMSA). Left empty, it is the full name:
-- never initials made up by the database (they read like "WFC" or "EEPC", which mean nothing in racing).
create or replace function private.series_short_name()
 returns trigger language plpgsql set search_path to ''
as $function$
begin
  new.short_name := coalesce(nullif(btrim(coalesce(new.short_name, '')), ''), btrim(new.name));
  return new;
end $function$;

update public.series set short_name = name where short_name in ('WFC', 'WOMS', 'WSMS', 'EEPC', 'MLMC');
