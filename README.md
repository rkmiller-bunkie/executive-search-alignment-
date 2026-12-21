# Leadership Alignment

Shasta County Office of Education's tool for school district executive searches. School boards and candidates complete matching leadership assessments, and county facilitators use the alignment reports to guide board discussion and interviews.

Built with Next.js, hosted on Vercel, with data and logins in Supabase.

## What's in this version

**Stage 1**
- Staff sign-in page (email and password; no public sign-up)
- First sign-in with a temporary password forces the staff member to choose their own
- Admin **Staff** page: create accounts with a temporary password, reset passwords, deactivate and reactivate
- Admin **Activity** page
- Full database schema with row-level security

**Stage 2**
- **New search**: district, position type, facilitator and dates
- **Question setup** per search: position presets, turn items on or off, add custom tradeoffs and reflection prompts, edit the time slider, live board and candidate preview. Questions lock once the first private link is created.
- **Board members**: add trustees, create a private link and a ready-to-paste invitation, create a fresh link with a reminder, remove someone who hasn't submitted
- **Private-link assessment** (`/a/<link>`): trustees complete the board version; links work once, expire after 14 days, and are stored only as a hash
- **Board round**: closes automatically when every trustee submits, or the facilitator can close it early

**Stage 3**
- **Candidates**: unlock once the board round is closed; same private links, ready-to-paste invitations (which never mention the board's assessment) and reminders
- **Board alignment check**: a summary of where the board agrees and where views diverge, top priorities by points, and every item labeled Strong agreement, General agreement, Mostly agree or Divided. No candidate information; trustees shown as Trustee A, B, C
- **Candidate alignment report**: gaps against the board average by domain, priority points, time balance, board disagreements and suggested interview questions
- **Print or save as PDF** from either report (letter size, interview questions on their own page)
- **Close search**: freezes every report, turns off outstanding links and sets the deletion date; **reopen** to fix a mistake
- **Automatic deletion** of closed searches after the retention period (12 months by default) via a nightly database job; admins can delete a search early
- Admin **Settings**: retention period, link lifetime, expiring-soon warning, and the list of scheduled deletions

**Interview guide**
- One **shared interview guide** per search, so every candidate is asked the same questions. County standard questions come first; leadership alignment questions are generated across all candidates from where the board feels strongly and where candidates differ, worded neutrally, each with the same follow-up prompts.
- Facilitators can edit, reorder or remove questions, then **finalize** the guide (locks it) before interviews. Printable panel packet with note space under each question.
- Candidate alignment reports now show a printed **Summary of alignment** (strongest alignment and largest differences) instead of per-candidate questions, plus **facilitator-only listening notes** that point to the shared questions most relevant to that candidate. The notes are never printed.

### How private links work

Only a SHA-256 hash of each link is stored, so a link can be shown to the facilitator only once, when it's created. To remind someone, create a new link: the old one stops working immediately. Board members and candidates never get database access; the server checks the link and saves their answers.

Optional environment variable: `SITE_URL` (for example `https://search.example.org`) makes links use a custom domain. Without it, links use whatever address the site was opened on.

## One-time setup

Do these in order. You'll need about 20 minutes.

### 1. Supabase: create the database

1. Sign in at [supabase.com](https://supabase.com) and click **New project**. Pick a US region and save the database password somewhere safe.
2. When it's ready, open **SQL Editor > New query**, paste the whole of [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) and click **Run**. It should finish with "Success. No rows returned".
   Then do the same with [`supabase/migrations/0002_table_grants.sql`](supabase/migrations/0002_table_grants.sql). Without it, sign-in fails with "permission denied for table profiles".
   Then run [`supabase/migrations/0003_retention_job.sql`](supabase/migrations/0003_retention_job.sql), which schedules the nightly deletion of expired searches. If it reports that `pg_cron` isn't available, turn on **Integrations > Cron** in Supabase and run it again.
   Then run [`supabase/migrations/0004_interview_guide.sql`](supabase/migrations/0004_interview_guide.sql), which adds storage for the interview guide.
3. Under **Authentication > Sign In / Providers**, turn **off** "Allow new users to sign up". Only the admin creates accounts.
4. Create your own login: **Authentication > Users > Add user > Create new user**, with your email and a strong password, and tick **Auto Confirm User**.
5. Make yourself admin: open [`supabase/create_first_admin.sql`](supabase/create_first_admin.sql), replace `you@example.org` with your email (three places), paste it into a new SQL query and run it.
6. Go to **Project Settings > API** (or **API Keys**) and keep this tab open. You need the Project URL, the anon/public key and the service_role key in the next step.

### 2. Vercel: put the site online

1. Sign in at [vercel.com](https://vercel.com) with GitHub and click **Add New > Project**.
2. Import this repository. Vercel detects Next.js automatically.
3. Before clicking Deploy, open **Environment Variables** and add:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon / public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key (**secret**) |

4. Click **Deploy**. When it finishes, open the site address Vercel gives you and sign in.
5. In Supabase, go to **Authentication > URL Configuration** and set **Site URL** to your Vercel address.

From now on, every change merged into the `main` branch on GitHub updates the live site automatically.

### Keep the service role key secret

The service role key can read and change everything in the database. It only ever lives in Vercel's environment variables and is only used on the server. Never put it in code, email, chat, or a variable starting with `NEXT_PUBLIC_`. If it's ever exposed, generate a new one in Supabase and update Vercel.

## Free-plan notes

- **Supabase Free** allows 2 active projects and pauses a project after about a week without activity. Data is kept; restore it from the Supabase dashboard before each search, or move to the Pro plan to avoid pausing.
- **Vercel Hobby** is meant for personal, non-commercial use. Check with county IT whether county use should be on Vercel Pro.

## Running it on a computer (for developers)

```bash
npm install
cp .env.example .env.local   # then fill in the three values
npm run dev                  # http://localhost:3000
npm run typecheck
npm run build
```

## How access works

| Who | How they get in | What they can do |
| --- | --- | --- |
| Admin | Email and password | Everything, including staff accounts and the activity log |
| Facilitator | Email and password | Run every search and view reports |
| Board member, candidate | A private link per person | Complete only their own assessment, once |

Access rules are enforced inside the database (row-level security), not only by hiding things on screen. Signed-out visitors can't read any table. Staff accounts, the activity log and settings can only be changed by the server after it checks the person's role.

## Project layout

```
src/app/login/                  Staff sign-in
src/app/(staff)/dashboard/      Searches list
src/app/(staff)/change-password/
src/app/(staff)/admin/staff/    Admin: staff accounts
src/app/(staff)/admin/activity/ Admin: activity log
src/lib/                        Supabase clients, auth checks, activity log helpers
src/middleware.ts               Keeps sessions fresh and protects staff pages
supabase/migrations/            Database schema and access rules
```

## Dependency note

`npm audit` reports a PostCSS advisory inside Next.js 15. It affects processing of untrusted CSS at build time; this project only builds its own CSS, so it isn't exploitable here. It clears when the project moves to Next.js 16.
