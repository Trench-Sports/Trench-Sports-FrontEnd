-- READ-ONLY. Run in the Supabase SQL editor; changes nothing.
-- Answers two questions about "new row violates row-level security policy for
-- table event_cells" (42501):
--   A. Are the two fixes live? (anon_session_uploads_signed_in.sql and
--      event_cells_insert_definer.sql)
--   B. Which case are the failing sessions in?

-- ── A. Live INSERT policies on event_cells ───────────────────────────────────
-- Fixed state: two rows.
--   event_cells_insert       {authenticated}       is_my_program_event(event_id)
--   event_cells_insert_anon  {anon,authenticated}  is_anon_event(event_id)
-- An inline "EXISTS (SELECT 1 FROM events e JOIN sessions s ...)" check, or
-- event_cells_insert_anon with roles {anon} only, means a fix is not applied.
select policyname, roles, with_check
from   pg_policies
where  schemaname = 'public' and tablename = 'event_cells' and cmd = 'INSERT';

select proname, prosecdef as security_definer
from   pg_proc
where  pronamespace = 'public'::regnamespace
  and  proname in ('is_my_program_event', 'is_anon_event', 'get_my_program_id');

-- ── B. Failing sessions, classified ──────────────────────────────────────────
-- uploader_program comes from the failing request's user (app_events.user_id).
--   anon session + signed in   -> needs anon_session_uploads_signed_in.sql
--   own program                -> needs event_cells_insert_definer.sql
--   other program              -> correct rejection: the outbox is replaying a
--                                 session recorded under another account
--   uploader has no program    -> profile.program_id is null; only anon
--                                 sessions can upload
--   events missing             -> events stage never landed; not an RLS case
with failed as (
  select distinct on (session_id)
         session_id, user_id, ts, error_code
  from   public.app_events
  where  name = 'session.upload_stage_failed'
    and  props->>'stage' = 'event_cells'
    and  ts > now() - interval '2 days'
  order  by session_id, ts desc
)
select f.ts,
       f.session_id,
       s.program_id                                   as session_program,
       s.core_team_id,
       p.program_id                                   as uploader_program,
       p.role                                         as uploader_role,
       (select count(*) from public.events e where e.session_id = f.session_id) as events,
       case
         when s.id is null                     then 'session missing'
         when f.user_id is null                then 'anon uploader'
         when s.program_id is null             then 'anon session + signed in'
         when p.program_id is null             then 'uploader has no program'
         when s.program_id = p.program_id      then 'own program'
         else                                       'other program'
       end                                            as diagnosis,
       f.error_code
from   failed f
left   join public.sessions s on s.id = f.session_id
left   join public.profiles p on p.user_id = f.user_id
order  by f.ts desc;
