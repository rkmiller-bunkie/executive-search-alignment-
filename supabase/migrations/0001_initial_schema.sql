-- Leadership Alignment: initial database schema
-- Run once in Supabase: SQL Editor > New query > paste this file > Run.
--
-- Security model
--   * Every table has row-level security (RLS) turned on.
--   * Signed-in, active county staff can work with searches through the site.
--   * Board members and candidates never sign in. Their private links are
--     checked on the server, which then reads and writes with the service
--     role key. They get no direct database access at all.
--   * Staff accounts, roles, the activity log and settings can only be changed
--     on the server with the service role, after the site checks permissions.

-- ---------------------------------------------------------------------------
-- Staff profiles (one row per county staff login)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'facilitator' check (role in ('admin', 'facilitator')),
  active boolean not null default true,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now(),
  deactivated_at timestamptz
);

-- Create a profile automatically whenever a login is created.
-- Role and the password-change flag come from app_metadata, which only the
-- service role can set (users cannot edit it themselves).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role, must_change_password)
  values (
    new.id,
    new.email,
    new.raw_app_meta_data ->> 'full_name',
    coalesce(new.raw_app_meta_data ->> 'role', 'facilitator'),
    coalesce((new.raw_app_meta_data ->> 'must_change_password')::boolean, true)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper checks used by the access rules below.
create function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and active
  );
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and active and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Searches (one per board request; never reused)
-- ---------------------------------------------------------------------------
create table public.searches (
  id uuid primary key default gen_random_uuid(),
  district_name text not null,
  position_type text not null check (position_type in ('superintendent_principal', 'superintendent', 'principal', 'other')),
  position_title text,
  facilitator_id uuid references public.profiles (id),
  start_date date,
  target_date date,
  status text not null default 'setting_up'
    check (status in ('setting_up', 'board_assessment', 'candidate_assessment', 'closed')),
  -- Snapshot of the questions chosen for this search (taken from the setup page).
  question_setup jsonb not null default '{}'::jsonb,
  -- Set when every trustee has submitted, or the facilitator closes the round.
  board_round_closed_at timestamptz,
  closed_at timestamptz,
  -- One year after closing by default (see settings.retention_months).
  delete_after date,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Participants: board members and candidates, each with a private link
-- ---------------------------------------------------------------------------
create table public.participants (
  id uuid primary key default gen_random_uuid(),
  search_id uuid not null references public.searches (id) on delete cascade,
  kind text not null check (kind in ('board', 'candidate')),
  name text not null,
  email text,
  -- Only a SHA-256 hash of the private link token is stored, never the token.
  token_hash text unique,
  link_expires_at timestamptz,
  status text not null default 'not_sent'
    check (status in ('not_sent', 'sent', 'submitted', 'expired')),
  sent_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);
create index participants_search_idx on public.participants (search_id);

-- ---------------------------------------------------------------------------
-- Responses: one per participant, written only by the server
-- ---------------------------------------------------------------------------
create table public.responses (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null unique references public.participants (id) on delete cascade,
  search_id uuid not null references public.searches (id) on delete cascade,
  answers jsonb not null,
  submitted_at timestamptz not null default now()
);
create index responses_search_idx on public.responses (search_id);

-- ---------------------------------------------------------------------------
-- Frozen reports: saved exactly as they stood when a search closed
-- ---------------------------------------------------------------------------
create table public.report_snapshots (
  id uuid primary key default gen_random_uuid(),
  search_id uuid not null references public.searches (id) on delete cascade,
  participant_id uuid references public.participants (id) on delete cascade,
  kind text not null check (kind in ('board_alignment', 'candidate_alignment')),
  data jsonb not null,
  frozen_at timestamptz not null default now(),
  frozen_by uuid references public.profiles (id)
);
create index report_snapshots_search_idx on public.report_snapshots (search_id);

-- ---------------------------------------------------------------------------
-- Activity log: who did what and when. Rows are never edited.
-- search_id is plain text on purpose so the one-line record of a deleted
-- search survives after the search itself is removed.
-- ---------------------------------------------------------------------------
create table public.activity_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id),
  action text not null,
  search_id uuid,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_log_created_idx on public.activity_log (created_at desc);

-- ---------------------------------------------------------------------------
-- Settings (admin-managed)
-- ---------------------------------------------------------------------------
create table public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.settings (key, value) values
  ('retention_months', '12'::jsonb),
  ('link_days', '14'::jsonb),
  ('reminder_days_before_expiry', '3'::jsonb);

-- Keep searches.updated_at current.
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger searches_touch
  before update on public.searches
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.searches enable row level security;
alter table public.participants enable row level security;
alter table public.responses enable row level security;
alter table public.report_snapshots enable row level security;
alter table public.activity_log enable row level security;
alter table public.settings enable row level security;

-- Nobody signed out can touch any table.
revoke all on all tables in schema public from anon;

-- Profiles: staff see their own row; admins see everyone. No direct writes.
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles: admin reads all" on public.profiles
  for select to authenticated using (public.is_admin());

-- Searches: every active staff member can see and work on every search.
-- Only admins can delete a search early.
create policy "searches: staff read" on public.searches
  for select to authenticated using (public.is_staff());
create policy "searches: staff create" on public.searches
  for insert to authenticated with check (public.is_staff());
create policy "searches: staff update" on public.searches
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "searches: admin delete" on public.searches
  for delete to authenticated using (public.is_admin());

-- Participants: staff manage them; tokens are only ever stored as hashes.
create policy "participants: staff read" on public.participants
  for select to authenticated using (public.is_staff());
create policy "participants: staff create" on public.participants
  for insert to authenticated with check (public.is_staff());
create policy "participants: staff update" on public.participants
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "participants: staff delete" on public.participants
  for delete to authenticated using (public.is_staff());

-- Responses: staff can read; only the server (service role) writes them.
create policy "responses: staff read" on public.responses
  for select to authenticated using (public.is_staff());

-- Frozen reports: staff can read and freeze; nobody can edit a frozen report.
create policy "report_snapshots: staff read" on public.report_snapshots
  for select to authenticated using (public.is_staff());
create policy "report_snapshots: staff create" on public.report_snapshots
  for insert to authenticated with check (public.is_staff());

-- Activity log: staff can read; only the server writes.
create policy "activity_log: staff read" on public.activity_log
  for select to authenticated using (public.is_staff());

-- Settings: staff can read; only admins change them, through the server.
create policy "settings: staff read" on public.settings
  for select to authenticated using (public.is_staff());
