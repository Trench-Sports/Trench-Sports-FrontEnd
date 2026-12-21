-- Unblock session_summaries upserts for anonymous (/m/home) sessions — the
-- stage after event_cells, failing the same way. Idempotent.
--
-- WHY
--
-- With event_cells fixed (event_cells_upsert_select_policy.sql), uploads now
-- reach session_summaries and fail 42501 there. Two gaps, both for sessions
-- with program_id NULL:
--   * INSERT: "session_summaries_insert_anon" applies TO anon only, and
--     "session_summaries_insert" needs program_id = get_my_program_id().
--     A signed-in uploader matches neither. anon_session_uploads_signed_in.sql
--     widened events / event_cells / impact_events to authenticated but missed
--     this table.
--   * SELECT: the upsert (ON CONFLICT (session_id) DO NOTHING) also checks the
--     new row against SELECT policies. Both existing ones need
--     program_id = get_my_program_id(), so neither anon nor a signed-in user
--     passes for an anon session.
--
-- The BEFORE INSERT trigger sync_summary_keys_from_session() overwrites
-- program_id from the parent session before WITH CHECK runs, so a client
-- can't send program_id = NULL to slip a program session through.
--
-- WHAT THIS EXPOSES
--
-- Anyone holding the anon key can read summaries of ANONYMOUS sessions,
-- limited by the column grant in entitlements.sql to session_id, the null
-- keys, mode, date_of_record, num_events, session_duration_ms and heatmap.
-- Program summaries are untouched.

drop policy if exists "session_summaries_insert_anon" on public.session_summaries;
create policy "session_summaries_insert_anon"
  on public.session_summaries for insert
  to anon, authenticated
  with check ( program_id is null );

drop policy if exists "session_summaries_select_anon" on public.session_summaries;
create policy "session_summaries_select_anon"
  on public.session_summaries for select
  to anon, authenticated
  using ( program_id is null );

notify pgrst, 'reload schema';

-- ── Verify ───────────────────────────────────────────────────────────────────
-- 1. Live policies. Paste this back if uploads still fail: one added from the
--    dashboard (like "anon insert event_cells" was) would show here.
--      select policyname, permissive, cmd, roles, with_check, qual
--      from pg_policies where tablename = 'session_summaries';
-- 2. Within ~30 s of opening the app on the recording device, the stuck
--    sessions get summaries:
--      select session_id, num_events from public.session_summaries
--      where session_id in ('ses_1792876536896_nogel','ses_1792877162325_h4jfx',
--                           'ses_1792878528865_iahqi','ses_1792878812025_v6dp0');
-- 3. No new upload failures since applying:
--      select client_ts, session_id, props->>'stage', error_code
--      from public.app_events where name = 'session.upload_stage_failed'
--      order by client_ts desc limit 10;
