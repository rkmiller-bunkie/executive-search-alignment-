-- Leadership Alignment: automatic deletion after the retention period
-- Run after 0001 and 0002.
--
-- When a search is closed, the site sets searches.delete_after to the
-- closing date plus the retention period (12 months by default, changeable
-- on the admin Settings page). Every night this job permanently deletes
-- searches whose date has arrived. Their participants, responses and frozen
-- reports are removed with them. The activity log keeps a one-line record.

create or replace function public.delete_expired_searches()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer := 0;
  s record;
begin
  for s in
    select id, district_name, delete_after
    from public.searches
    where status = 'closed'
      and delete_after is not null
      and delete_after <= (now() at time zone 'America/Los_Angeles')::date
  loop
    insert into public.activity_log (actor_id, action, search_id, detail)
    values (null, 'search_deleted_retention', s.id,
            jsonb_build_object('district', s.district_name, 'delete_after', s.delete_after));
    delete from public.searches where id = s.id;
    removed := removed + 1;
  end loop;
  return removed;
end;
$$;

-- Only the database itself (and the server) may run it. Functions are
-- executable by everyone by default, so remove that.
revoke all on function public.delete_expired_searches() from public, anon, authenticated;
grant execute on function public.delete_expired_searches() to service_role;

-- Schedule it nightly at 2:15 a.m. Pacific (10:15 UTC) with pg_cron.
-- If this part fails, turn on the Cron integration in Supabase
-- (Integrations > Cron) and run this file again.
create extension if not exists pg_cron;

select cron.schedule(
  'delete-expired-searches',
  '15 10 * * *',
  $$select public.delete_expired_searches();$$
);
