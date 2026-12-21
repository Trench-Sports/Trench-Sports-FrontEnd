-- Unblock event_cells upserts for anonymous (/m/home) sessions. Idempotent.
--
-- WHY
--
-- repro_event_cells_rls.sql, run as a signed-in admin against an anon
-- session's event: a plain INSERT passes, the app's upsert
-- (INSERT ... ON CONFLICT (event_id, r, c) DO NOTHING) fails 42501.
-- With ON CONFLICT, Postgres also checks the new row against the table's
-- SELECT policies. The only one, "event_cells_select", needs
--   s.program_id = get_my_program_id()
-- and anon sessions have program_id NULL, so no uploader passes it: not
-- signed-in users, and not anon, which has no SELECT policy on event_cells at
-- all. The INSERT policies added in anon_session_uploads_signed_in.sql were
-- never the problem. Uploads broke when idempotent_session_upload.sql moved
-- every stage to upsert.
--
-- WHAT THIS EXPOSES
--
-- Anyone holding the anon key can read event_cells rows of ANONYMOUS
-- sessions, limited by the column grant in event_cells_upsert_grant.sql to
-- (event_id, r, c): which cells were hit in each strike. Voltages, timing and
-- peaks stay unreadable, and program sessions are untouched.

drop policy if exists "event_cells_select_anon" on public.event_cells;
create policy "event_cells_select_anon"
  on public.event_cells for select
  to anon, authenticated
  using ( public.is_anon_event(event_id) );

-- "anon insert event_cells" was added from the dashboard with
-- WITH CHECK (true): anon could insert cells under ANY event, including a
-- program's. "event_cells_insert_anon" (is_anon_event) already covers the
-- legitimate anon case, and "home_insert_event_cells" is the same rule again,
-- so both go.
drop policy if exists "anon insert event_cells"  on public.event_cells;
drop policy if exists "home_insert_event_cells"  on public.event_cells;

notify pgrst, 'reload schema';

-- ── Verify ───────────────────────────────────────────────────────────────────
-- 1. Rerun repro_event_cells_rls.sql: insert_upsert should now be "ok".
-- 2. Within ~30 s of opening the app on the recording device, the stuck
--    sessions get their cells:
--      select e.session_id, count(*) from public.event_cells c
--        join public.events e using (event_id)
--      where e.session_id in ('ses_1792876536896_nogel','ses_1792877162325_h4jfx',
--                             'ses_1792878528865_iahqi','ses_1792878812025_v6dp0')
--      group by 1;
