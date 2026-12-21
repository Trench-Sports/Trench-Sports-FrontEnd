-- supabase/athletes_under13_anonymize.sql
-- Legal review, Nov 2026: no identifying information may be stored for
-- athletes under 13. They must be entered as "Athlete 1", "Athlete 2", etc.
--
-- An athlete is treated as under 13 when the coach ticks "Under 13"
-- (athletes.under_13) OR the stored date_of_birth says so (roster imports
-- carry DOB). The create/edit UIs hide the identifying fields
-- (src/lib/age.ts), but with no API layer the client can write athletes
-- directly, so the rule has to live here too.
--
-- Limitation (open question with legal): an athlete saved with neither the
-- flag nor a DOB is not checked.
--
-- ORDER: run this BEFORE deploying the frontend that writes under_13.
-- Idempotent. Safe to re-run.

alter table public.athletes
  add column if not exists under_13 boolean not null default false;

create or replace function public.athletes_anonymize_under13()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  if new.date_of_birth is not null
     and new.date_of_birth > (current_date - interval '13 years')::date then
    new.under_13 := true;
  end if;

  if not new.under_13 then
    return new;
  end if;

  -- Keep an existing "Athlete N" label on update; otherwise take the next N in
  -- this Program.
  if tg_op = 'UPDATE' and old.first_name = 'Athlete' and old.last_name ~ '^[0-9]+$' then
    new.first_name := old.first_name;
    new.last_name  := old.last_name;
  elsif new.first_name = 'Athlete' and new.last_name ~ '^[1-9][0-9]*$' then
    null;
  else
    select coalesce(max(last_name::integer), 0) + 1
      into n
      from public.athletes
     where program_id = new.program_id
       and first_name = 'Athlete'
       and last_name ~ '^[0-9]+$'
       and id <> new.id;
    new.first_name := 'Athlete';
    new.last_name  := n::text;
  end if;

  new.email       := null;
  new.city        := null;
  new.state       := null;
  new.ams_user_id := null;
  return new;
end;
$$;

drop trigger if exists athletes_anonymize_under13 on public.athletes;
create trigger athletes_anonymize_under13
  before insert or update of first_name, last_name, email, city, state, ams_user_id, date_of_birth, under_13
  on public.athletes
  for each row execute function public.athletes_anonymize_under13();

-- ── One-off, DESTRUCTIVE: anonymize under-13 athletes already stored ─────────
-- Overwrites their names; cannot be undone. Preview first:
--   select id, program_id, first_name, last_name, date_of_birth
--     from public.athletes
--    where date_of_birth > (current_date - interval '13 years')::date;
-- Then run deliberately. One UPDATE per row so each trigger call sees the
-- numbers already handed out:
--   do $$
--   declare r record;
--   begin
--     for r in select id from public.athletes
--               where date_of_birth > (current_date - interval '13 years')::date
--               order by program_id, created_at
--     loop
--       update public.athletes set under_13 = true where id = r.id;
--     end loop;
--   end $$;
