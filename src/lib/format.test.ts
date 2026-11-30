import assert from "node:assert/strict";
import test from "node:test";
import { daysUntil, todayInManila } from "./format.ts";

test("todayInManila uses Philippine time, not UTC", () => {
  // 17:30 UTC on Dec 1 is already 01:30 on Dec 2 in Manila.
  assert.equal(todayInManila(new Date("2026-12-01T17:30:00Z")), "2026-12-02");
  assert.equal(todayInManila(new Date("2026-12-01T03:00:00Z")), "2026-12-01");
});

test("daysUntil counts whole calendar days in Manila", () => {
  const now = new Date("2026-12-01T03:00:00Z"); // 11:00 AM Dec 1, Manila
  assert.equal(daysUntil("2026-12-28", now), 27);
  assert.equal(daysUntil("2026-12-01", now), 0);
  assert.equal(daysUntil("2026-11-30", now), -1);
  assert.equal(daysUntil(null, now), null);
  assert.equal(daysUntil("", now), null);
});
