-- Leadership Alignment: table permissions
-- Run after 0001_initial_schema.sql.
--
-- Newer Supabase projects don't automatically grant the signed-in role
-- (authenticated) or the server role (service_role) access to tables created
-- in SQL. Without these grants, sign-in fails with
-- "permission denied for table profiles".
--
-- These grants only open the door. Row-level security (set up in 0001)
-- still decides what each person can read or change. Signed-out visitors
-- (anon) get no access.

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

grant execute on function public.is_staff() to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;

-- Apply the same to tables added in later stages.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;
