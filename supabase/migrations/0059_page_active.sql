-- A page without a subscription isn't shown to fans ("This page isn't active yet"). Exempt pages always are.
alter table public.profiles add column if not exists billing_exempt boolean not null default false;
update public.profiles set billing_exempt = true where slug = 'louisdeletraz';
create or replace function public.page_active(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when (select billing_exempt from public.profiles where id = p) then true
    when exists (select 1 from public.billing b where b.profile_id = p and b.status in ('active', 'trialing', 'past_due')) then true
    else case coalesce((select value->>'mode' from public.app_settings where key = 'billing'), 'off')
      when 'live' then false
      when 'test' then not exists (select 1 from public.profile_members m join public.admins a on a.user_id = m.user_id where m.profile_id = p)
      else true end
  end
$$;
grant execute on function public.page_active(uuid) to anon, authenticated;
