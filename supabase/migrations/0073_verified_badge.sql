-- verified badge (paid option; for now set by an admin) + only admins or the server may set it or a free page
alter table public.profiles add column if not exists verified boolean not null default false;

create or replace function private.profiles_guard() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not private.is_admin() then
    if tg_op = 'INSERT' then
      new.verified := false; new.billing_exempt := false;
    else
      new.verified := old.verified; new.billing_exempt := old.billing_exempt;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles for each row execute function private.profiles_guard();
