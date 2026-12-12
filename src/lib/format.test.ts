import { test } from "node:test";
import assert from "node:assert/strict";
import { ago, daysSince, signed, pct, usd, utc, longDate, tone } from "./format.ts";

test("signed and pct: typographic minus, no sign on zero, null is n/a", () => {
  assert.equal(signed(39.4), "+39");
  assert.equal(signed(-61.6), "−62");
  assert.equal(signed(-0.2), "0");
  assert.equal(pct(1.234, 2), "+1.23%");
  assert.equal(pct(-0.004, 2), "0.00%");
  assert.equal(pct(null), "n/a");
});

test("dates are UTC", () => {
  assert.equal(utc("2026-12-12T03:04:00Z"), "12 Dec 03:04 UTC");
  assert.equal(longDate("2026-12-12T23:59:00Z"), "12 December");
  assert.equal(longDate("2026-12-12T00:00:00Z", true), "12 December 2026");
});

test("tone follows side or sign", () => {
  assert.equal(tone("long"), "text-long");
  assert.equal(tone(-2), "text-short");
  assert.equal(tone(0), "text-muted");
  assert.equal(tone(null), "text-muted");
});

test("usd: compact dollars, null is n/a", () => {
  assert.equal(usd(2_160_812_497), "$2.2B");
  assert.equal(usd(607_683), "$607.7K");
  assert.equal(usd(null), "n/a");
});

test("daysSince and ago: whole days, never negative", () => {
  const now = Date.parse("2026-12-12T13:00:00Z");
  assert.equal(daysSince("2026-12-10T19:49:59Z", now), 1);
  assert.equal(daysSince("2026-12-12T13:05:00Z", now), 0);
  assert.deepEqual([0, 1, 61].map(ago), ["today", "1 day ago", "61 days ago"]);
});
