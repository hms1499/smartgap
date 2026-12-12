import { test } from "node:test";
import assert from "node:assert/strict";
import { confidence, detectEvents, signalReturn, type SignalRow, type OpenEvent } from "./rules.ts";

const sign = (g: number | null) => (g == null || g === 0 ? null : g > 0 ? "long" : "short");
const row = (gap: number | null, n = 10): SignalRow => ({ gap, dir: sign(gap), smartN: n, crowdN: n });
const run = (rows: (SignalRow | null)[], open?: OpenEvent) =>
  detectEvents(new Map([[1, rows]]), new Map(open ? [[1, open]] : []));

test("confidence tiers use the smaller side", () => {
  assert.equal(confidence({ gap: 0, dir: "long", smartN: 5, crowdN: 50 }), "high");
  assert.equal(confidence({ gap: 0, dir: "long", smartN: 50, crowdN: 3 }), "medium");
  assert.equal(confidence({ gap: 0, dir: "long", smartN: 2, crowdN: 50 }), "low");
});

test("opens only after 2 qualifying snapshots in the same direction", () => {
  assert.deepEqual(run([row(50)]), []);
  assert.deepEqual(run([row(50), row(30)]), []);
  assert.deepEqual(run([row(50), row(-50)]), []);
  assert.deepEqual(run([row(-45), row(-60)]), [{ kind: "open", assetId: 1, direction: "short", gap: 45, confidence: "high" }]);
});

test("low confidence never opens", () => {
  assert.deepEqual(run([row(90, 2), row(90, 2)]), []);
});

test("hysteresis: stays open between GAP_CLOSE and GAP_OPEN, closes below", () => {
  const ev = { id: 7, direction: "long" as const, peakGap: 50 };
  assert.deepEqual(run([row(30), row(50)], ev), []);
  assert.deepEqual(run([row(20), row(30)], ev), [{ kind: "close", assetId: 1, eventId: 7, reason: "gap_closed" }]);
});

test("tracks peak gap", () => {
  assert.deepEqual(run([row(70)], { id: 7, direction: "long", peakGap: 50 }), [{ kind: "peak", assetId: 1, eventId: 7, peakGap: 70 }]);
});

test("flip closes and reopens immediately when the new side qualifies", () => {
  const ev = { id: 7, direction: "long" as const, peakGap: 50 };
  assert.deepEqual(run([row(-60), row(50)], ev), [
    { kind: "close", assetId: 1, eventId: 7, reason: "flipped" },
    { kind: "open", assetId: 1, direction: "short", gap: 60, confidence: "high", flippedFrom: 7 },
  ]);
  assert.deepEqual(run([row(-30)], ev), [{ kind: "close", assetId: 1, eventId: 7, reason: "flipped" }]);
});

test("disappeared closes only after 3 missing snapshots", () => {
  const ev = { id: 7, direction: "long" as const, peakGap: 50 };
  assert.deepEqual(run([null, null, row(50)], ev), []);
  assert.deepEqual(run([null, null, null], ev), [{ kind: "close", assetId: 1, eventId: 7, reason: "disappeared" }]);
});

test("signalReturn: direction-aware, null on missing price", () => {
  assert.equal(signalReturn("long", 100, 110), 10);
  assert.equal(signalReturn("short", 100, 110), -10);
  assert.equal(signalReturn("long", null, 110), null);
  assert.equal(signalReturn("long", 100, null), null);
  assert.equal(signalReturn("long", 0, 1), null);
});

test("signalReturn: a price that has not moved at all is a closed market, not a result", () => {
  assert.equal(signalReturn("short", 134.35, 134.35), null);
  assert.equal(signalReturn("long", 134.35, 134.35, { entry: 100, exit: 105 }), null);
});

test("signalReturn: measured against the market's move when one is given", () => {
  // The asset rose 4% while the market rose 10%: top traders were right to be less bullish on it
  assert.equal(signalReturn("short", 100, 104, { entry: 50, exit: 55 }), 6);
  assert.equal(signalReturn("long", 100, 104, { entry: 50, exit: 55 }), -6);
  assert.equal(signalReturn("long", 100, 104, { entry: 50, exit: 50 }), 4);
});

test("signalReturn: never falls back to the raw move when the market price is missing", () => {
  assert.equal(signalReturn("long", 100, 104, { entry: 50, exit: null }), null);
  assert.equal(signalReturn("long", 100, 104, { entry: null, exit: 55 }), null);
});
