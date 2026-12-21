-- supabase/profiles_age_attestation.sql
-- Account holders tick "I am 18 or older" (legal review, Nov 2026:
-- click-through age certification) in addition to giving a date of birth.
--
-- ORDER: run this BEFORE deploying the frontend that reads age_confirmed_at.
-- The router selects this column; without it every signed-in user is bounced
-- to onboarding.
--
-- Idempotent. Safe to re-run.

alter table public.profiles
  add column if not exists age_confirmed_at timestamptz;

-- Backfill: anyone who already passed the 18+ DOB check counts as confirmed,
-- so existing users aren't sent back through onboarding.
update public.profiles
   set age_confirmed_at = coalesce(created_at, now())
 where age_confirmed_at is null
   and date_of_birth is not null
   and date_of_birth <= (current_date - interval '18 years')::date;

-- date_of_birth is still collected alongside the checkbox: it double-checks
-- the 18+ rule (profiles_min_age.sql trigger) and powers the in-app birthday
-- message (src/components/birthdayGreeting.tsx). Disclose both purposes in the
-- privacy policy.
