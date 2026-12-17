-- Leadership Alignment: shared interview guide
-- Run after 0001 to 0003.
--
-- Each search has one interview guide that every candidate is asked from.
-- It is generated from all candidates' alignment results, edited by the
-- facilitator, then finalized (locked) before interviews begin.

alter table public.searches
  add column if not exists interview_guide jsonb,
  add column if not exists guide_finalized_at timestamptz;
