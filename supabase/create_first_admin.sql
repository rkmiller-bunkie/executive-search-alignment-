-- Make your own login the first admin.
--
-- 1. In Supabase, go to Authentication > Users > Add user > Create new user.
--    Enter your email and a strong password, and tick "Auto Confirm User".
-- 2. Replace the email below with yours, then run this in SQL Editor.
--
-- After this, create every other staff account from the site's Staff page.

update public.profiles
set role = 'admin',
    must_change_password = false,
    full_name = coalesce(full_name, 'Administrator')
where email = 'you@example.org';

-- Keep the role in the login's app_metadata too, so it survives if the
-- profile is ever rebuilt.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'you@example.org';

-- Check: this should show one row with role = admin.
select email, role, active from public.profiles where email = 'you@example.org';
