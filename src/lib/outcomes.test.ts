import { test } from "node:test";
import assert from "node:assert/strict";
import { closestPrice, HORIZONS, TOLERANCE_MS } from "./outcomes.ts";

const t0 = Date.parse("2026-12-13T03:00:00Z");
const min = 60_000;

test("closestPrice: nearest priced candidate inside the tolerance window", () => {
  assert.equal(closestPrice(t0, [{ at: t0 - 20 * min, price: 1 }, { at: t0 + 5 * min, price: 2 }, { at: t0 + 10 * min, price: 3 }]), 2);
});

test("closestPrice: skips unpriced candidates, ignores anything outside the window", () => {
  assert.equal(closestPrice(t0, [{ at: t0 + 1 * min, price: null }, { at: t0 - 25 * min, price: 7 }]), 7);
  assert.equal(closestPrice(t0, [{ at: t0 + TOLERANCE_MS + 1, price: 9 }]), null);
  assert.equal(closestPrice(t0, []), null);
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
