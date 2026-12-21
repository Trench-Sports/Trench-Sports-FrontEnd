-- Let a SIGNED-IN device finish uploading an ANONYMOUS session.
--
-- /m/home records sessions with program_id = NULL. If the user is signed in
-- when the upload (or the 30 s outbox replay) runs, the request uses the
-- authenticated role, and neither insert path matches:
--   * "event_cells_insert" (authenticated) needs sessions.program_id = get_my_program_id()
--   * "event_cells_insert_anon" only applies TO anon
-- -> "new row violates row-level security policy for table event_cells".
--
-- Fix: apply the anon-row policies to authenticated as well. The checks are
-- unchanged, so a signed-in user gets no more than the anon key already
-- allows: inserts only under sessions whose program_id IS NULL. Idempotent.

drop policy if exists "events_insert_anon" on public.events;
create policy "events_insert_anon"
  on public.events for insert
  to anon, authenticated
  with check ( public.is_anon_session(session_id) );

drop policy if exists "event_cells_insert_anon" on public.event_cells;
create policy "event_cells_insert_anon"
  on public.event_cells for insert
  to anon, authenticated
  with check ( public.is_anon_event(event_id) );

drop policy if exists impact_events_insert_anon on public.impact_events;
create policy impact_events_insert_anon
  on public.impact_events for insert
  to anon, authenticated
  with check ( public.is_anon_session(session_id) );

notify pgrst, 'reload schema';

-- ── Verification ─────────────────────────────────────────────────────────────
-- 1. Policies now cover both roles:
--      select tablename, policyname, roles from pg_policies
--      where policyname in ('events_insert_anon','event_cells_insert_anon','impact_events_insert_anon');
-- 2. Within ~30 s the outbox should replay nogel and h4jfx. Then:
--      select session_id, count(*) from public.event_cells c
--        join public.events e using (event_id)
--      where e.session_id in ('ses_1792876536896_nogel','ses_1792877162325_h4jfx')
--      group by 1;
