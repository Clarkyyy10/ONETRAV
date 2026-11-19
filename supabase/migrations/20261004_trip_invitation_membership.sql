-- Trip invitations are distinct from trip membership. All invitation state
-- transitions go through the transactional RPCs below.

alter table public.trip_members
  add column if not exists role public.member_role not null default 'member';

-- Preserve current effective roles, then make every trip creator its Host.
update public.trip_members tm
set role = gm.role
from public.trips t
join public.group_members gm on gm.group_id = t.group_id
where tm.trip_id = t.id and gm.user_id = tm.user_id;

update public.trip_members tm
set role = 'owner'
from public.trips t
where tm.trip_id = t.id and tm.user_id = t.created_by;

create or replace function private.app_is_trip_member(tid uuid)
returns boolean language sql security definer stable set search_path = '' as $$
  select exists(
    select 1 from public.trip_members tm
    where tm.trip_id = tid and tm.user_id = (select auth.uid())
      and tm.participation_status = 'going'
  );
$$;

create or replace function private.app_can_manage_trip_finance(tid uuid)
returns boolean language sql security definer stable set search_path = '' as $$
  select exists(
    select 1
    from public.trip_members tm
    where tm.trip_id = tid and tm.user_id = (select auth.uid())
      and tm.participation_status = 'going'
      and tm.role in ('owner', 'admin', 'treasurer')
  );
$$;

create or replace function private.app_can_manage_trip_members(tid uuid)
returns boolean language sql security definer stable set search_path = '' as $$
  select exists(
    select 1 from public.trip_members tm
    where tm.trip_id = tid and tm.user_id = (select auth.uid())
      and tm.participation_status = 'going' and tm.role in ('owner', 'admin')
  );
$$;

drop policy if exists inv_insert on public.invitations;
drop policy if exists inv_update on public.invitations;
drop policy if exists inv_delete on public.invitations;
drop policy if exists tm_insert on public.trip_members;
drop policy if exists tm_update on public.trip_members;
drop policy if exists tm_delete on public.trip_members;

create policy tm_insert_host on public.trip_members
for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.trips t
    where t.id = trip_id and t.created_by = (select auth.uid())
  )
);

create or replace function public.create_trip_invitation(
  p_trip_id uuid,
  p_invitee_id uuid,
  p_role public.member_role default 'member'
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_trip public.trips%rowtype;
  v_invitation_id uuid;
  v_invitee_name text;
begin
  if v_actor is null then raise exception 'not_authenticated'; end if;
  if p_invitee_id = v_actor then raise exception 'cannot_invite_self'; end if;
  if p_role not in ('member', 'treasurer') then raise exception 'invalid_invitation_role'; end if;

  select * into v_trip from public.trips where id = p_trip_id;
  if not found then raise exception 'trip_not_found'; end if;
  if not private.app_can_manage_trip_members(p_trip_id) then
    raise exception 'not_allowed';
  end if;

  select name into v_invitee_name from public.profiles where id = p_invitee_id;
  if not found then raise exception 'invitee_not_found'; end if;
  if exists (
    select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = p_invitee_id
      and participation_status = 'going'
  ) then raise exception 'already_a_member'; end if;
  if exists (
    select 1 from public.invitations
    where trip_id = p_trip_id and invitee_id = p_invitee_id and status = 'pending'
  ) then raise exception 'already_invited'; end if;

  insert into public.invitations (
    trip_id, inviter_id, invitee_id, role, status, expires_at
  ) values (
    p_trip_id, v_actor, p_invitee_id, p_role, 'pending', now() + interval '14 days'
  ) returning id into v_invitation_id;

  insert into public.activity_logs (
    group_id, trip_id, actor_user_id, action, entity_type, entity_id, metadata
  ) values (
    v_trip.group_id, p_trip_id, v_actor, 'invitation.sent', 'invitation',
    v_invitation_id,
    jsonb_build_object('kind', 'member', 'text', 'Invited ' || v_invitee_name || ' to the trip', 'target_user_id', p_invitee_id)
  );
  return v_invitation_id;
end;
$$;

create or replace function public.accept_trip_invitation(p_invitation_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_inv public.invitations%rowtype;
  v_trip public.trips%rowtype;
  v_actor_name text;
  v_count integer;
begin
  if v_actor is null then return 'not_authenticated'; end if;
  select * into v_inv from public.invitations
    where id = p_invitation_id and invitee_id = v_actor for update;
  if not found then return 'not_found'; end if;
  if v_inv.status = 'accepted' and exists (
    select 1 from public.trip_members where trip_id = v_inv.trip_id and user_id = v_actor
  ) then return 'already_member'; end if;
  if v_inv.status <> 'pending' then return 'unavailable'; end if;
  if v_inv.expires_at is not null and v_inv.expires_at <= now() then
    update public.invitations set status = 'expired', responded_at = now() where id = v_inv.id;
    return 'expired';
  end if;

  select * into v_trip from public.trips where id = v_inv.trip_id;
  if not found then return 'trip_not_found'; end if;

  update public.invitations
    set status = 'accepted', responded_at = now()
    where id = v_inv.id and status = 'pending';

  insert into public.group_members (group_id, user_id, role, status)
  values (v_trip.group_id, v_actor, 'member', 'active')
  on conflict (group_id, user_id) do update set
    status = 'active';

  insert into public.trip_members (
    trip_id, user_id, role, contribution_target_centavos, participation_status
  ) values (v_inv.trip_id, v_actor, v_inv.role, 0, 'going')
  on conflict (trip_id, user_id) do update set
    participation_status = 'going', role = excluded.role;

  if v_trip.contribution_mode = 'equal' then
    select count(*) into v_count from public.trip_members
      where trip_id = v_inv.trip_id and participation_status = 'going';
    if v_count > 0 then
      with ranked as (
        select id, row_number() over (order by id) as position
        from public.trip_members
        where trip_id = v_inv.trip_id and participation_status = 'going'
      )
      update public.trip_members tm set contribution_target_centavos =
        (v_trip.target_centavos / v_count) +
        case when ranked.position <= (v_trip.target_centavos % v_count) then 1 else 0 end
      from ranked where tm.id = ranked.id;
    end if;
  end if;

  select name into v_actor_name from public.profiles where id = v_actor;
  insert into public.activity_logs (
    group_id, trip_id, actor_user_id, action, entity_type, entity_id, metadata
  ) values (
    v_trip.group_id, v_inv.trip_id, v_actor, 'invitation.accepted', 'invitation',
    v_inv.id,
    jsonb_build_object('kind', 'member', 'text', coalesce(v_actor_name, 'A member') || ' joined the trip', 'target_user_id', v_actor)
  );
  return 'accepted';
end;
$$;

create or replace function public.decline_trip_invitation(p_invitation_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_inv public.invitations%rowtype;
  v_trip public.trips%rowtype;
  v_actor_name text;
begin
  if v_actor is null then return 'not_authenticated'; end if;
  select * into v_inv from public.invitations
    where id = p_invitation_id and invitee_id = v_actor for update;
  if not found then return 'not_found'; end if;
  if v_inv.status <> 'pending' then return 'unavailable'; end if;
  if v_inv.expires_at is not null and v_inv.expires_at <= now() then
    update public.invitations set status = 'expired', responded_at = now() where id = v_inv.id;
    return 'expired';
  end if;
  select * into v_trip from public.trips where id = v_inv.trip_id;
  update public.invitations set status = 'declined', responded_at = now() where id = v_inv.id;
  select name into v_actor_name from public.profiles where id = v_actor;
  insert into public.activity_logs (group_id, trip_id, actor_user_id, action, entity_type, entity_id, metadata)
  values (v_trip.group_id, v_inv.trip_id, v_actor, 'invitation.declined', 'invitation', v_inv.id,
    jsonb_build_object('kind', 'member', 'text', coalesce(v_actor_name, 'A user') || ' declined the trip invitation', 'target_user_id', v_actor));
  return 'declined';
end;
$$;

create or replace function public.cancel_trip_invitation(p_invitation_id uuid, p_trip_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_inv public.invitations%rowtype;
  v_trip public.trips%rowtype;
  v_invitee_name text;
begin
  if v_actor is null then return 'not_authenticated'; end if;
  select * into v_trip from public.trips where id = p_trip_id;
  if not found then return 'not_found'; end if;
  if not private.app_can_manage_trip_members(p_trip_id) then return 'not_allowed'; end if;
  select * into v_inv from public.invitations
    where id = p_invitation_id and trip_id = p_trip_id for update;
  if not found then return 'not_found'; end if;
  if v_inv.status <> 'pending' then return 'unavailable'; end if;
  update public.invitations set status = 'cancelled', responded_at = now() where id = v_inv.id;
  select name into v_invitee_name from public.profiles where id = v_inv.invitee_id;
  insert into public.activity_logs (group_id, trip_id, actor_user_id, action, entity_type, entity_id, metadata)
  values (v_trip.group_id, p_trip_id, v_actor, 'invitation.cancelled', 'invitation', v_inv.id,
    jsonb_build_object('kind', 'member', 'text', 'Cancelled ' || coalesce(v_invitee_name, 'a user') || '''s invitation', 'target_user_id', v_inv.invitee_id));
  return 'cancelled';
end;
$$;

create or replace function public.update_trip_member_role(
  p_trip_id uuid,
  p_user_id uuid,
  p_role public.member_role
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_trip public.trips%rowtype;
  v_previous public.member_role;
begin
  if v_actor is null then return 'not_authenticated'; end if;
  if p_role not in ('admin', 'treasurer', 'member') then return 'not_allowed'; end if;
  select * into v_trip from public.trips where id = p_trip_id;
  if not found then return 'not_found'; end if;
  if not private.app_can_manage_trip_members(p_trip_id) then return 'not_allowed'; end if;
  if p_user_id = v_trip.created_by then return 'host_protected'; end if;
  select role into v_previous from public.trip_members
    where trip_id = p_trip_id and user_id = p_user_id and participation_status = 'going'
    for update;
  if not found then return 'not_found'; end if;
  update public.trip_members set role = p_role where trip_id = p_trip_id and user_id = p_user_id;
  insert into public.activity_logs (group_id, trip_id, actor_user_id, action, entity_type, entity_id, metadata)
  values (v_trip.group_id, p_trip_id, v_actor, 'member.role_changed', 'member', p_user_id,
    jsonb_build_object('kind', 'member', 'text', 'Changed a trip member role to ' || p_role::text,
      'target_user_id', p_user_id, 'previous_role', v_previous::text, 'new_role', p_role::text));
  return 'updated';
end;
$$;

create or replace function public.remove_trip_member(p_trip_id uuid, p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_trip public.trips%rowtype;
  v_name text;
  v_count integer;
begin
  if v_actor is null then return 'not_authenticated'; end if;
  select * into v_trip from public.trips where id = p_trip_id;
  if not found then return 'not_found'; end if;
  if not private.app_can_manage_trip_members(p_trip_id) then return 'not_allowed'; end if;
  if p_user_id = v_trip.created_by then return 'host_protected'; end if;
  update public.trip_members set participation_status = 'left'
    where trip_id = p_trip_id and user_id = p_user_id and participation_status = 'going';
  if not found then return 'not_found'; end if;

  if v_trip.contribution_mode = 'equal' then
    select count(*) into v_count from public.trip_members
      where trip_id = p_trip_id and participation_status = 'going';
    if v_count > 0 then
      with ranked as (
        select id, row_number() over (order by id) as position
        from public.trip_members
        where trip_id = p_trip_id and participation_status = 'going'
      )
      update public.trip_members tm set contribution_target_centavos =
        (v_trip.target_centavos / v_count) +
        case when ranked.position <= (v_trip.target_centavos % v_count) then 1 else 0 end
      from ranked where tm.id = ranked.id;
    end if;
  end if;

  select name into v_name from public.profiles where id = p_user_id;
  insert into public.activity_logs (group_id, trip_id, actor_user_id, action, entity_type, entity_id, metadata)
  values (v_trip.group_id, p_trip_id, v_actor, 'member.removed', 'member', p_user_id,
    jsonb_build_object('kind', 'member', 'text', 'Removed ' || coalesce(v_name, 'a member') || ' from the trip', 'target_user_id', p_user_id));
  return 'removed';
end;
$$;

revoke all on function public.create_trip_invitation(uuid, uuid, public.member_role) from public;
revoke all on function public.accept_trip_invitation(uuid) from public;
revoke all on function public.decline_trip_invitation(uuid) from public;
revoke all on function public.cancel_trip_invitation(uuid, uuid) from public;
revoke all on function public.update_trip_member_role(uuid, uuid, public.member_role) from public;
revoke all on function public.remove_trip_member(uuid, uuid) from public;
grant execute on function public.create_trip_invitation(uuid, uuid, public.member_role) to authenticated;
grant execute on function public.accept_trip_invitation(uuid) to authenticated;
grant execute on function public.decline_trip_invitation(uuid) to authenticated;
grant execute on function public.cancel_trip_invitation(uuid, uuid) to authenticated;
grant execute on function public.update_trip_member_role(uuid, uuid, public.member_role) to authenticated;
grant execute on function public.remove_trip_member(uuid, uuid) to authenticated;

