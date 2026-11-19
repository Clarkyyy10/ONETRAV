import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("storage writes are scoped to an avatar owner or trip manager", () => {
  const sql = readFileSync("supabase/migrations/20261027_storage_hardening.sql", "utf8");
  assert.match(sql, /drop policy if exists "media authed insert"/);
  assert.match(sql, /bucket_id = 'avatars'[\s\S]*storage\.foldername\(name\).*auth\.uid/);
  assert.match(sql, /bucket_id = 'trip-covers'[\s\S]*app_can_manage_trip_members/);
  assert.match(sql, /create policy "media owned delete"/);
});

test("resource mutations retain a trip-id predicate", () => {
  const source = readFileSync("src/app/app/trips/[tripId]/actions.ts", "utf8");
  const scopedPredicates = source.match(/\.eq\("trip_id", parsed\.data\.tripId\)/g) ?? [];
  assert.ok(scopedPredicates.length >= 16, "expected trip-scoped mutation and ownership checks");
  assert.match(source, /The payer must be an active member of this trip/);
  assert.match(source, /That itinerary day does not belong to this trip/);
});

test("trip creation is atomic and trip access follows active trip membership", () => {
  const sql = readFileSync("supabase/migrations/20261027_trip_lifecycle_hardening.sql", "utf8");
  assert.match(sql, /create policy trips_select[\s\S]*app_is_trip_member\(id\)/);
  assert.match(sql, /create policy trips_update[\s\S]*app_can_manage_trip_members\(id\)/);
  assert.match(sql, /create or replace function public\.create_trip/);
  assert.match(sql, /insert into public\.trip_members/);
  assert.match(sql, /insert into public\.activity_logs/);
  assert.match(sql, /create or replace function public\.update_trip_settings/);
  assert.match(sql, /p_target_centavos \/ v_count/);
});

test("budget writes and cost splits require finance roles; media buckets are capped", () => {
  const sql = readFileSync("supabase/migrations/20261120_finance_and_media_hardening.sql", "utf8");
  assert.match(sql, /file_size_limit = 5 \* 1024 \* 1024/);
  assert.match(sql, /allowed_mime_types = array\['image\/avif'/);
  assert.match(sql, /drop policy if exists bi_write on public\.budget_items/);
  assert.match(sql, /create policy bi_insert[\s\S]*?app_can_manage_trip_finance/);
  assert.match(sql, /create policy bi_update[\s\S]*?app_can_manage_trip_finance/);
  assert.match(sql, /create policy bi_delete[\s\S]*?app_can_manage_trip_finance/);
  assert.match(sql, /drop policy if exists ep_write on public\.expense_participants/);
  assert.match(sql, /create policy ep_insert[\s\S]*?app_can_edit_expense_split/);
  assert.doesNotMatch(sql, /create policy ep_\w+ [\s\S]*?using \(private\.app_is_trip_member\(trip_id\)\)/);
});
