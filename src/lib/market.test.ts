import { test } from "node:test";
import assert from "node:assert/strict";
import { usMarketOpen } from "./market.ts";

test("usMarketOpen: NY hours, weekdays only, DST-aware", () => {
  assert.equal(usMarketOpen(new Date("2026-12-12T15:00:00Z")), false); // Saturday
  assert.equal(usMarketOpen(new Date("2026-12-14T14:29:00Z")), false); // Mon 09:29 EST
  assert.equal(usMarketOpen(new Date("2026-12-14T14:30:00Z")), true);  // Mon 09:30 EST
  assert.equal(usMarketOpen(new Date("2026-12-14T20:59:00Z")), true);  // Mon 15:59 EST
  assert.equal(usMarketOpen(new Date("2026-12-14T21:00:00Z")), false); // Mon 16:00 EST
  assert.equal(usMarketOpen(new Date("2026-07-06T13:30:00Z")), true);  // Mon 09:30 EDT
});
