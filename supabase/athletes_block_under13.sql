-- supabase/athletes_block_under13.sql
-- Privacy policy, Nov 16 2026: "Our Services is not intended for children
-- under 13 years of age." Athletes under 13 may no longer be added at all.
-- Replaces athletes_under13_anonymize.sql, which stored them as "Athlete N".
--
-- The create/edit/import UIs require a coach to confirm each athlete is 13+
-- and reject rows whose DOB says otherwise (src/lib/age.ts). With no API
-- layer the client can write athletes directly, so the rule lives here too.
--
-- What this enforces: no athlete row may be inserted, or updated, with
-- under_13 = true or a date_of_birth less than 13 years ago. An athlete saved
-- without a DOB relies on the coach's in-app confirmation.
--
-- Existing under-13 rows are NOT touched by this file: the trigger only fires
-- when date_of_birth or under_13 is written, so they stay editable (other
-- columns) and deletable. See the one-off section at the bottom.
--
-- ORDER: safe to run before or after the frontend deploy. Idempotent.

-- The old trigger rewrote names to "Athlete N" before this check could see
-- them. Remove it so under-13 writes fail instead of being anonymized.
drop trigger if exists athletes_anonymize_under13 on public.athletes;
drop function if exists public.athletes_anonymize_under13();

create or replace function public.athletes_block_under13()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.under_13
     or (new.date_of_birth is not null
         and new.date_of_birth > (current_date - interval '13 years')::date) then
    raise exception 'Trench Sports is not available for athletes under 13.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists athletes_block_under13 on public.athletes;
create trigger athletes_block_under13
  before insert or update of date_of_birth, under_13
  on public.athletes
  for each row execute function public.athletes_block_under13();

-- ── One-off: under-13 athletes already stored ───────────────────────────────
-- The policy says: "If we learn we have collected or received Personal
-- Information from a child under 13 without verification of parental
-- consent, we will delete that information." Preview first:
--
--   select a.id, a.program_id, a.first_name, a.last_name, a.date_of_birth, a.under_13,
--          (select count(*) from public.sessions s where s.athlete_id = a.id) as sessions
--     from public.athletes a
--    where a.under_13
--       or a.date_of_birth > (current_date - interval '13 years')::date;
--
-- Deleting these rows is DESTRUCTIVE and cannot be undone; it also needs
-- whatever cascade/cleanup the athlete-delete flow in editAthlete.jsx does for
-- sessions and events. Decide and run deliberately — not part of this file.
