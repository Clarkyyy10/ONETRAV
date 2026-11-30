import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { equalContributionTargets, invitationResultMessage } from "./invitations.ts";

test("pending invitations do not change an equal split", () => {
  const targets = equalContributionTargets(3_000_000, 6);
  assert.deepEqual(targets, Array(6).fill(500_000));
});

test("an accepted seventh member is included without losing centavos", () => {
  const targets = equalContributionTargets(3_000_000, 7);
  assert.equal(targets.length, 7);
  assert.equal(targets.reduce((sum, value) => sum + value, 0), 3_000_000);
  assert.ok(Math.max(...targets) - Math.min(...targets) <= 1);
});

test("invalid participant counts do not create targets", () => {
  assert.deepEqual(equalContributionTargets(3_000_000, 0), []);
});

test("invitation status messages are friendly and specific", () => {
  assert.equal(invitationResultMessage("accepted"), null);
  assert.equal(invitationResultMessage("already_member"), "You're already a member of this trip.");
  assert.equal(invitationResultMessage("expired"), "This invitation has expired.");
  assert.equal(invitationResultMessage("unavailable"), "This invitation is no longer available.");
});

test("the database migration enforces the atomic invitation contract", () => {
  const sql = readFileSync(
    "supabase/migrations/20261004_trip_invitation_membership.sql",
    "utf8",
  );
  assert.match(sql, /create or replace function public\.accept_trip_invitation/);
  assert.match(sql, /where id = p_invitation_id and invitee_id = v_actor for update/);
  assert.match(sql, /v_inv\.expires_at <= now\(\)/);
  assert.match(sql, /on conflict \(trip_id, user_id\) do update/);
  assert.match(sql, /'invitation\.accepted'/);
  assert.match(sql, /drop policy if exists inv_update/);
});

test("trip roles and removal remain scoped to one trip", () => {
  const sql = readFileSync(
    "supabase/migrations/20261004_trip_invitation_membership.sql",
    "utf8",
  );
  assert.match(sql, /add column if not exists role public\.member_role/);
  assert.match(sql, /create or replace function public\.update_trip_member_role/);
  assert.match(sql, /create or replace function public\.remove_trip_member/);
  assert.doesNotMatch(sql, /update public\.group_members set status = 'removed'/);
});

