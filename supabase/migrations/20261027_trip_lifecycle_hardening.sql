-- Make trip creation atomic and make trip-level roles authoritative for trip
-- visibility and settings management.

drop policy if exists trips_select on public.trips;
drop policy if exists trips_update on public.trips;

create policy trips_select on public.trips
for select to authenticated
using (private.app_is_trip_member(id));

create policy trips_update on public.trips
for update to authenticated
using (private.app_can_manage_trip_members(id))
with check (private.app_can_manage_trip_members(id));

create or replace function public.update_trip_settings(
  p_trip_id uuid,
  p_name text,
  p_destination text,
  p_description text,
  p_start_date date,
  p_end_date date,
  p_funding_deadline date,
  p_status public.trip_status,
  p_target_centavos bigint,
  p_contribution_mode text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_group_id uuid;
  v_count integer;
begin
  if v_actor is null then return 'not_authenticated'; end if;
  if not private.app_can_manage_trip_members(p_trip_id) then return 'not_allowed'; end if;
  if nullif(trim(p_name), '') is null or length(trim(p_name)) > 120 then return 'invalid'; end if;
  if p_target_centavos < 0 or p_contribution_mode not in ('equal', 'custom') then return 'invalid'; end if;
  if p_start_date is not null and p_end_date is not null and p_end_date < p_start_date then
    return 'invalid';
  end if;
  if p_start_date is not null and p_funding_deadline is not null and p_funding_deadline > p_start_date then
    return 'invalid';
  end if;

  select group_id into v_group_id from public.trips where id = p_trip_id for update;
  if not found then return 'not_found'; end if;

  update public.trips set
    name = trim(p_name),
    destination = nullif(trim(p_destination), ''),
    description = nullif(trim(p_description), ''),
    start_date = p_start_date,
    end_date = p_end_date,
    funding_deadline = p_funding_deadline,
    status = p_status,
    target_centavos = p_target_centavos,
    contribution_mode = p_contribution_mode
  where id = p_trip_id;

  if p_contribution_mode = 'equal' then
    select count(*) into v_count from public.trip_members
    where trip_id = p_trip_id and participation_status = 'going';
    if v_count > 0 then
      with ranked as (
        select id, row_number() over (order by id) as position
        from public.trip_members
        where trip_id = p_trip_id and participation_status = 'going'
      )
      update public.trip_members tm set contribution_target_centavos =
        (p_target_centavos / v_count) +
        case when ranked.position <= (p_target_centavos % v_count) then 1 else 0 end
      from ranked where tm.id = ranked.id;
    end if;
  end if;

  insert into public.activity_logs (
    group_id, trip_id, actor_user_id, action, entity_type, entity_id, metadata
  ) values (
    v_group_id, p_trip_id, v_actor, 'trip.updated', 'trip', p_trip_id,
    jsonb_build_object('kind', 'budget', 'text', 'Updated the trip details')
  );
  return 'updated';
end;
$$;

create or replace function public.ensure_personal_group(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_group_id uuid;
  v_name text := coalesce(nullif(trim(p_name), ''), 'My');
begin
  if v_actor is null then raise exception 'not_authenticated'; end if;

  select id into v_group_id
  from public.groups
  where owner_id = v_actor
  order by created_at
  limit 1
  for update;

  if v_group_id is null then
    insert into public.groups (name, owner_id)
    values (v_name || '''s group', v_actor)
    returning id into v_group_id;
  end if;

  insert into public.group_members (group_id, user_id, role, status)
  values (v_group_id, v_actor, 'owner', 'active')
  on conflict (group_id, user_id) do update
  set role = 'owner', status = 'active';

  return v_group_id;
end;
$$;

create or replace function public.create_trip(
  p_name text,
  p_destination text,
  p_start_date date,
  p_end_date date,
  p_target_centavos bigint,
  p_cover_seed text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_name text;
  v_group_id uuid;
  v_trip_id uuid;
begin
  if v_actor is null then raise exception 'not_authenticated'; end if;
  if nullif(trim(p_name), '') is null then raise exception 'invalid_name'; end if;
  if length(trim(p_name)) > 120 then raise exception 'invalid_name'; end if;
  if p_target_centavos < 0 then raise exception 'invalid_target'; end if;
  if p_start_date is not null and p_end_date is not null and p_end_date < p_start_date then
    raise exception 'invalid_dates';
  end if;

  select name into v_actor_name from public.profiles where id = v_actor;
  v_group_id := public.ensure_personal_group(coalesce(v_actor_name, 'My'));

  insert into public.trips (
    group_id, name, destination, start_date, end_date, status,
    target_centavos, cover_seed, created_by
  ) values (
    v_group_id,
    trim(p_name),
    nullif(trim(p_destination), ''),
    p_start_date,
    p_end_date,
    case when p_target_centavos > 0 then 'funding'::public.trip_status else 'planning'::public.trip_status end,
    p_target_centavos,
    nullif(trim(p_cover_seed), ''),
    v_actor
  ) returning id into v_trip_id;

  insert into public.trip_members (
    trip_id, user_id, role, contribution_target_centavos, participation_status
  ) values (
    v_trip_id, v_actor, 'owner', p_target_centavos, 'going'
  );

  insert into public.activity_logs (
    group_id, trip_id, actor_user_id, action, entity_type, entity_id, metadata
  ) values (
    v_group_id, v_trip_id, v_actor, 'trip.created', 'trip', v_trip_id,
    jsonb_build_object('kind', 'member', 'text', 'Created the trip "' || trim(p_name) || '"')
  );

  return v_trip_id;
end;
$$;

revoke all on function public.ensure_personal_group(text) from public;
revoke all on function public.create_trip(text, text, date, date, bigint, text) from public;
revoke all on function public.update_trip_settings(uuid, text, text, text, date, date, date, public.trip_status, bigint, text) from public;
grant execute on function public.ensure_personal_group(text) to authenticated;
grant execute on function public.create_trip(text, text, date, date, bigint, text) to authenticated;
grant execute on function public.update_trip_settings(uuid, text, text, text, date, date, date, public.trip_status, bigint, text) to authenticated;
