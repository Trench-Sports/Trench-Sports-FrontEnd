-- Reproduce the event_cells 42501 and report WHY, in one result set.
-- The SQL editor only shows the last statement, so every check writes into a
-- diag.* setting and the final SELECT reads them back. Each test insert is
-- undone by raising inside its own block, so nothing is changed.

-- Pick the failing session's first event and the uploader while still postgres.
select set_config('diag.event_id',
         (select event_id from public.events
           where session_id = 'ses_1792876536896_nogel'
           order by event_id limit 1), false),
       set_config('request.jwt.claims',
         json_build_object(
           'sub',  (select user_id from public.app_events
                     where name = 'session.upload_stage_failed'
                       and session_id = 'ses_1792876536896_nogel'
                       and user_id is not null
                     limit 1),
           'role', 'authenticated')::text, false),
       set_config('diag.anon_as_postgres',
         public.is_anon_event((select event_id from public.events
                                where session_id = 'ses_1792876536896_nogel'
                                order by event_id limit 1))::text, false);

set role authenticated;

do $$
declare
  ev text := current_setting('diag.event_id');
begin
  perform set_config('diag.uid',        coalesce(auth.uid()::text, 'NULL'), false);
  perform set_config('diag.my_program', coalesce(public.get_my_program_id()::text, 'NULL'), false);
  perform set_config('diag.anon_as_user', public.is_anon_event(ev)::text, false);
  perform set_config('diag.mine_as_user', public.is_my_program_event(ev)::text, false);

  -- A: plain insert. Fails only if an INSERT policy check rejects the row.
  begin
    insert into public.event_cells (event_id, r, c, samples) values (ev, -1, -1, 1);
    raise exception 'diag_ok';  -- undo the row
  exception when others then
    perform set_config('diag.insert_plain',
      case when sqlerrm = 'diag_ok' then 'ok' else sqlstate || ' ' || sqlerrm end, false);
  end;

  -- B: what the app sends (upsert, ignoreDuplicates).
  begin
    insert into public.event_cells (event_id, r, c, samples) values (ev, -2, -2, 1)
    on conflict (event_id, r, c) do nothing;
    raise exception 'diag_ok';  -- undo the row
  exception when others then
    perform set_config('diag.insert_upsert',
      case when sqlerrm = 'diag_ok' then 'ok' else sqlstate || ' ' || sqlerrm end, false);
  end;
end $$;

reset role;
select set_config('request.jwt.claims', '', false);

-- Back as postgres. One row with every answer.
select current_setting('diag.event_id')         as event_id,
       current_setting('diag.uid')              as uid,
       current_setting('diag.my_program')       as my_program,
       current_setting('diag.anon_as_postgres') as is_anon_event_as_postgres,
       current_setting('diag.anon_as_user')     as is_anon_event_as_user,
       current_setting('diag.mine_as_user')     as is_my_program_event_as_user,
       current_setting('diag.insert_plain')     as insert_plain,
       current_setting('diag.insert_upsert')    as insert_upsert,
       (select json_agg(json_build_object(
                 'policy', policyname, 'permissive', permissive, 'cmd', cmd,
                 'roles', roles, 'check', with_check, 'using', qual))
          from pg_policies
         where schemaname = 'public' and tablename = 'event_cells') as policies,
       (select json_agg(json_build_object(
                 'fn', p.proname, 'definer', p.prosecdef,
                 'owner', r.rolname, 'owner_bypassrls', r.rolbypassrls))
          from pg_proc p join pg_roles r on r.oid = p.proowner
         where p.pronamespace = 'public'::regnamespace
           and p.proname in ('is_anon_event', 'is_my_program_event', 'get_my_program_id')) as helpers,
       (select json_build_object('owner', pg_get_userbyid(relowner),
                                 'force_rls', relforcerowsecurity)
          from pg_class where oid = 'public.events'::regclass) as events_table;
