import { test } from "node:test";
import assert from "node:assert/strict";
import { benchmarkSlug, closestQuote, HORIZONS, openedAtLaunch, TOLERANCE_MS } from "./outcomes.ts";

const t0 = Date.parse("2026-12-13T03:00:00Z");
const min = 60_000;

test("closestQuote: nearest priced candidate inside the tolerance window, with the market price of the same snapshot", () => {
  const near = { at: t0 + 5 * min, price: 2, market: 20 };
  assert.equal(closestQuote(t0, [{ at: t0 - 20 * min, price: 1, market: 10 }, near, { at: t0 + 10 * min, price: 3, market: 30 }]), near);
});

test("closestQuote: skips unpriced candidates, ignores anything outside the window", () => {
  assert.equal(closestQuote(t0, [{ at: t0 + 1 * min, price: null }, { at: t0 - 25 * min, price: 7 }])?.price, 7);
  assert.equal(closestQuote(t0, [{ at: t0 + TOLERANCE_MS + 1, price: 9 }]), null);
  assert.equal(closestQuote(t0, []), null);
});

test("benchmarkSlug: crypto against BTC, stocks against the S&P 500, nothing against itself", () => {
  assert.equal(benchmarkSlug("crypto", "crypto-sol"), "crypto-btc");
  assert.equal(benchmarkSlug("equities", "equities-amd"), "equities-sp500");
  assert.equal(benchmarkSlug("crypto", "crypto-btc"), null);
  assert.equal(benchmarkSlug("equities", "equities-sp500"), null);
  assert.equal(benchmarkSlug("commodities", "commodities-xau"), null);
  assert.equal(benchmarkSlug(null, "x"), null);
});

test("openedAtLaunch: a gap found by the first snapshots was already open when tracking began", () => {
  assert.equal(openedAtLaunch(t0 + 3 * min, t0), true);
  assert.equal(openedAtLaunch(t0 + 30 * min, t0), true);
  assert.equal(openedAtLaunch(t0 + 31 * min, t0), false);
});

test("horizons are 1d and 7d", () => {
  assert.deepEqual(HORIZONS.map((h) => h.col), ["ret_1d", "ret_7d"]);
});

import { summarize, isDue } from "./outcomes.ts";

test("summarize: n, hit rate and median over known returns only", () => {
  assert.deepEqual(summarize([2, -1, null, 4]), { n: 3, hits: 2, hitRate: 2 / 3, median: 2 });
  assert.deepEqual(summarize([1, 3]), { n: 2, hits: 2, hitRate: 1, median: 2 });
  assert.deepEqual(summarize([null]), { n: 0, hits: 0, hitRate: null, median: null });
  assert.equal(summarize([0]).hits, 0); // a flat return is not a hit
});

test("isDue: horizon plus tolerance has passed", () => {
  const day = 24 * 3600_000;
  assert.equal(isDue(0, day, day + TOLERANCE_MS), false);
  assert.equal(isDue(0, day, day + TOLERANCE_MS + 1), true);
});
