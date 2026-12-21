-- Signed-in uploads of event_cells fail RLS for sessions in the user's OWN
-- program when the user can't SELECT that session's events.
--
-- "event_cells_insert" (rls_policies.sql) checks with an inline subquery:
--     EXISTS (SELECT 1 FROM events e JOIN sessions s ... WHERE s.program_id = get_my_program_id())
-- That subquery runs under the caller's RLS, so it only sees events the caller
-- can READ. "events_select" requires role = 'admin', or role = 'coach' AND the
-- session's core_team_id = my core team. A session saved from /m/home with no
-- core team (or by any non-admin, non-coach role) has events the uploader just
-- inserted but cannot see -> EXISTS is false -> "new row violates row-level
-- security policy for table event_cells". events itself inserts fine because
-- its check only reads sessions.
--
-- Same trap reenable_rls_anon_uploads.sql documents for anon, same cure: do
-- the ownership lookup in a SECURITY DEFINER helper so it ignores read
-- visibility. The rule is unchanged: the event's session must belong to my
-- program. Idempotent.

create or replace function public.is_my_program_event(p_event_id text)
  returns boolean
  language sql
  stable
  security definer
  set search_path = public
as $$
  select exists (
    select 1
    from   public.events   e
    join   public.sessions s on s.id = e.session_id
    where  e.event_id = p_event_id
      and  s.program_id is not null
      and  s.program_id = public.get_my_program_id()
  );
$$;

create or replace function public.is_my_program_session(p_session_id text)
  returns boolean
  language sql
  stable
  security definer
  set search_path = public
as $$
  select exists (
    select 1
    from   public.sessions s
    where  s.id = p_session_id
      and  s.program_id is not null
      and  s.program_id = public.get_my_program_id()
  );
$$;

revoke execute on function public.is_my_program_event(text)   from public;
revoke execute on function public.is_my_program_session(text) from public;
grant  execute on function public.is_my_program_event(text)   to authenticated;
grant  execute on function public.is_my_program_session(text) to authenticated;

drop policy if exists "event_cells_insert" on public.event_cells;
create policy "event_cells_insert"
  on public.event_cells for insert
  to authenticated
  with check ( public.is_my_program_event(event_id) );

-- impact_events_rw_via_session checks with an inline EXISTS on sessions, which
-- has the same visibility trap if sessions_select is role-scoped. Additive
-- INSERT-only policy so the next stage can't fail the same way.
drop policy if exists impact_events_insert_own_program on public.impact_events;
create policy impact_events_insert_own_program
  on public.impact_events for insert
  to authenticated
  with check ( public.is_my_program_session(session_id) );

notify pgrst, 'reload schema';

-- ── Diagnose (run as-is in the SQL editor) ───────────────────────────────────
-- The failing sessions: anon (program_id null) or in a program, and with which
-- core team. Signed-in + program set + core_team_id null = the case above.
--   select id, program_id, core_team_id, created_by, started_at_ms
--   from public.sessions order by started_at_ms desc limit 5;
--   select user_id, program_id, role from public.profiles
--   where user_id = '<your auth user id>';
--
-- ── Verify ───────────────────────────────────────────────────────────────────
--   select tablename, policyname, roles, with_check from pg_policies
--   where tablename in ('event_cells','impact_events') and cmd = 'INSERT';
