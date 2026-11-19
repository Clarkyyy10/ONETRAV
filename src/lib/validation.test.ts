import assert from "node:assert/strict";
import test from "node:test";
import {
  isIsoCalendarDate,
  MAX_PESOS,
  MAX_QUANTITY,
  pesoAmountSchema,
  positivePesoAmountSchema,
  quantitySchema,
} from "./validation.ts";

test("calendar date validation rejects normalized and malformed dates", () => {
  assert.equal(isIsoCalendarDate("2028-02-29"), true);
  assert.equal(isIsoCalendarDate("2027-02-29"), false);
  assert.equal(isIsoCalendarDate("2026-13-01"), false);
  assert.equal(isIsoCalendarDate("2026-04-31"), false);
  assert.equal(isIsoCalendarDate("04/30/2026"), false);
});

test("peso amounts are capped and must be finite", () => {
  assert.equal(pesoAmountSchema.safeParse("0").success, true);
  assert.equal(pesoAmountSchema.safeParse("1500.50").success, true);
  assert.equal(pesoAmountSchema.safeParse(String(MAX_PESOS)).success, true);
  assert.equal(pesoAmountSchema.safeParse(String(MAX_PESOS + 1)).success, false);
  assert.equal(pesoAmountSchema.safeParse("-1").success, false);
  assert.equal(pesoAmountSchema.safeParse("Infinity").success, false);
  assert.equal(positivePesoAmountSchema.safeParse("0").success, false);
  assert.equal(positivePesoAmountSchema.safeParse("1e15").success, false);
});

test("quantities must be whole, non-negative and bounded", () => {
  assert.equal(quantitySchema.safeParse("3").success, true);
  assert.equal(quantitySchema.safeParse("2.5").success, false);
  assert.equal(quantitySchema.safeParse(String(MAX_QUANTITY + 1)).success, false);
});
