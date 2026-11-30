-- Sign-in: when a password doesn't match, tell whether the email has an account at all,
-- so the page can switch to Sign up (no account) or offer a sign-in code (forgot password).
create or replace function public.email_has_account(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users where lower(email) = lower(btrim(p_email)) and deleted_at is null)
$$;
revoke all on function public.email_has_account(text) from public;
grant execute on function public.email_has_account(text) to anon, authenticated;
