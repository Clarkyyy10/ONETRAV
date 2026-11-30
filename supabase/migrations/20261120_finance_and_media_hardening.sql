-- Enforce upload limits and finance permissions in the database, not just the UI.
--
-- 1. Media buckets: cap file size at 5 MB and accept only the image types the
--    upload component offers. Previously these checks ran only in the browser.
-- 2. Budget items: per the permission spec, members view the budget while
--    Host/Admin/Treasurer manage it. Writes now require a finance role.
-- 3. Expense participants (cost shares): only finance roles or the person who
--    recorded the parent expense may change a split.

-- 1 · Storage limits -----------------------------------------------------------
update storage.buckets
set file_size_limit = 5 * 1024 * 1024,
    allowed_mime_types = array['image/avif', 'image/gif', 'image/jpeg', 'image/png', 'image/webp']
where id in ('avatars', 'trip-covers');

-- 2 · Budget items ---------------------------------------------------------------
drop policy if exists bi_write on public.budget_items;
drop policy if exists bi_insert on public.budget_items;
drop policy if exists bi_update on public.budget_items;
drop policy if exists bi_delete on public.budget_items;

create policy bi_insert on public.budget_items
for insert to authenticated
with check (
  private.app_can_manage_trip_finance(trip_id)
  and created_by = (select auth.uid())
);

create policy bi_update on public.budget_items
for update to authenticated
using (private.app_can_manage_trip_finance(trip_id))
with check (private.app_can_manage_trip_finance(trip_id));

create policy bi_delete on public.budget_items
for delete to authenticated
using (private.app_can_manage_trip_finance(trip_id));

-- 3 · Expense participants -------------------------------------------------------
create or replace function private.app_can_edit_expense_split(p_expense uuid, p_trip uuid)
returns boolean language sql security definer stable set search_path = '' as $$
  select private.app_can_manage_trip_finance(p_trip)
    or exists (
      select 1 from public.expenses e
      where e.id = p_expense
        and e.trip_id = p_trip
        and e.created_by = (select auth.uid())
        and private.app_is_trip_member(p_trip)
    );
$$;

revoke all on function private.app_can_edit_expense_split(uuid, uuid) from public;
grant execute on function private.app_can_edit_expense_split(uuid, uuid) to authenticated;

drop policy if exists ep_write on public.expense_participants;
drop policy if exists ep_insert on public.expense_participants;
drop policy if exists ep_update on public.expense_participants;
drop policy if exists ep_delete on public.expense_participants;

create policy ep_insert on public.expense_participants
for insert to authenticated
with check (
  private.app_can_edit_expense_split(expense_id, trip_id)
  and exists (
    select 1 from public.trip_members tm
    where tm.trip_id = expense_participants.trip_id
      and tm.user_id = expense_participants.user_id
  )
);

create policy ep_update on public.expense_participants
for update to authenticated
using (private.app_can_edit_expense_split(expense_id, trip_id))
with check (private.app_can_edit_expense_split(expense_id, trip_id));

create policy ep_delete on public.expense_participants
for delete to authenticated
using (private.app_can_edit_expense_split(expense_id, trip_id));
