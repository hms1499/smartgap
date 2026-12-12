import { test } from "node:test";
import assert from "node:assert/strict";
import { usMarketOpen, oiChange24h } from "./market.ts";

test("usMarketOpen: NY hours, weekdays only, DST-aware", () => {
  assert.equal(usMarketOpen(new Date("2026-12-12T15:00:00Z")), false); // Saturday
  assert.equal(usMarketOpen(new Date("2026-12-14T14:29:00Z")), false); // Mon 09:29 EST
  assert.equal(usMarketOpen(new Date("2026-12-14T14:30:00Z")), true);  // Mon 09:30 EST
  assert.equal(usMarketOpen(new Date("2026-12-14T20:59:00Z")), true);  // Mon 15:59 EST
  assert.equal(usMarketOpen(new Date("2026-12-14T21:00:00Z")), false); // Mon 16:00 EST
  assert.equal(usMarketOpen(new Date("2026-07-06T13:30:00Z")), true);  // Mon 09:30 EDT
});

const H = 3600_000;

test("oiChange24h: compares the latest OI with the sample nearest 24h earlier", () => {
  const s = [{ t: 0, oi: 100 }, { t: 12 * H, oi: 999 }, { t: 24.5 * H, oi: 110 }];
  assert.equal(oiChange24h(s), 10);
});

test("oiChange24h: null without a sample within 1h of 24h ago, or without data", () => {
  assert.equal(oiChange24h([{ t: 0, oi: 100 }, { t: 3 * H, oi: 120 }]), null);
  assert.equal(oiChange24h([]), null);
  assert.equal(oiChange24h([{ t: 0, oi: null }, { t: 24 * H, oi: 50 }]), null);
});
