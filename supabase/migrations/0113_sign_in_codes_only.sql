-- Sign-in is by a code sent by email only (no passwords). Existing accounts keep their email;
-- their old passwords are removed so the only way in is the code.
update auth.users
set encrypted_password = null,
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) - 'has_password'
where coalesce(encrypted_password, '') <> '' or raw_user_meta_data ? 'has_password';
