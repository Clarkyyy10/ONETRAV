-- Restrict public media writes to the authenticated user's own avatar folder
-- or to trip folders managed by the authenticated user.

create or replace function private.try_uuid(value text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return value::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

drop policy if exists "media authed insert" on storage.objects;
drop policy if exists "media authed update" on storage.objects;
drop policy if exists "media authed delete" on storage.objects;

create policy "media owned insert" on storage.objects
for insert to authenticated
with check (
  (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  or (
    bucket_id = 'trip-covers'
    and private.app_can_manage_trip_members(
      private.try_uuid((storage.foldername(name))[1])
    )
  )
);

create policy "media owned update" on storage.objects
for update to authenticated
using (
  (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  or (
    bucket_id = 'trip-covers'
    and private.app_can_manage_trip_members(
      private.try_uuid((storage.foldername(name))[1])
    )
  )
)
with check (
  (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  or (
    bucket_id = 'trip-covers'
    and private.app_can_manage_trip_members(
      private.try_uuid((storage.foldername(name))[1])
    )
  )
);

create policy "media owned delete" on storage.objects
for delete to authenticated
using (
  (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  or (
    bucket_id = 'trip-covers'
    and private.app_can_manage_trip_members(
      private.try_uuid((storage.foldername(name))[1])
    )
  )
);
