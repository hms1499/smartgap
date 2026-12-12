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
