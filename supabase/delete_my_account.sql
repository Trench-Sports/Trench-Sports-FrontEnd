-- supabase/delete_my_account.sql
-- Real account deletion (legal review, Nov 2026). The old "Delete account"
-- button only deleted the profiles row and left the auth login (email +
-- password hash) in place. This RPC deletes the login and the person's own
-- personal data in one transaction.
--
-- What is deleted: auth.users row (email, password hash, auth sessions and
-- identities cascade inside the auth schema), profiles row, the person's
-- telemetry (app_events), invite redemptions, internal_admins row, and their
-- own team_members coach rows.
--
-- What is kept: Program data the person created — teams, athletes, sessions,
-- invites. That belongs to the Program (we act as processor for it), so the
-- authorship columns are set to NULL instead of deleting the rows.
--
-- Idempotent (create or replace). Safe to re-run.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  -- Detach authorship from Program-owned rows.
  update public.teams        set created_by    = null where created_by    = uid;
  update public.athletes     set coach_user_id = null where coach_user_id = uid;
  update public.athletes     set created_by    = null where created_by    = uid;
  update public.team_members set added_by      = null where added_by      = uid;
  update public.coach_invites set created_by   = null where created_by    = uid;
  update public.sessions     set created_by    = null where created_by    = uid;

  -- The person's own rows.
  delete from public.team_members             where coach_user_id = uid;
  delete from public.coach_invite_redemptions where user_id = uid;
  delete from public.app_events               where user_id = uid;
  delete from public.internal_admins          where user_id = uid;
  delete from public.profiles                 where user_id = uid;

  -- The login itself: email, password hash, refresh tokens, identities.
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
