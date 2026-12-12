import { test } from "node:test";
import assert from "node:assert/strict";
import { depth, groupMarks, mapDomain, placeLabels, type LabelInput } from "./map.ts";

test("depth: steps at 10, 25 and 40 on either side, null stays null", () => {
  assert.deepEqual([0, -9.9, 10, -25, 39.9, 40, -67].map(depth), ["land", "land", "shoal", "shelf", "shelf", "deep", "deep"]);
  assert.equal(depth(null), null);
});

test("mapDomain: keeps headroom, never narrower than 120 points, copes with no data", () => {
  assert.deepEqual(mapDomain([-33, 100]), [-49, 122]);
  const [lo, hi] = mapDomain([90, 100]);
  assert.ok(hi - lo >= 120);
  assert.deepEqual(mapDomain([]), [-112, 122]);
});

test("groupMarks: merges assets on the same point, drops rows with a missing side", () => {
  const marks = groupMarks([
    { s: "META", restNet: 100, smartNet: 100 }, { s: "TSLA", restNet: 100, smartNet: 100 },
    { s: "BTC", restNet: 62.6, smartNet: 23.8 }, { s: "X", restNet: null, smartNet: 10 },
  ]);
  assert.deepEqual(marks.map((m) => m.rows.map((r) => r.s)), [["META", "TSLA"], ["BTC"]]);
});

test("placeLabels: labels stay inside, never overlap each other or another dot; hopeless ones are null", () => {
  const items: LabelInput[] = Array.from({ length: 12 }, (_, i) => ({ key: String(i), px: 200 + i * 9, py: 60, w: 70, h: 18, r: 6 }));
  const W = 500, H = 200, placed = placeLabels(items, W, H);
  const boxes = items.flatMap((i) => { const p = placed.get(i.key); return p ? [{ key: i.key, l: i.px + p.dx, t: i.py + p.dy, r: i.px + p.dx + i.w, b: i.py + p.dy + i.h }] : []; });
  assert.ok(boxes.length >= 4 && boxes.length < items.length);
  for (const a of boxes) {
    assert.ok(a.l >= 0 && a.t >= 0 && a.r <= W && a.b <= H);
    for (const b of boxes) if (a.key !== b.key) assert.ok(a.l >= b.r || a.r <= b.l || a.t >= b.b || a.b <= b.t);
    for (const d of items) if (d.key !== a.key) assert.ok(a.l >= d.px + 6 || a.r <= d.px - 6 || a.t >= 66 || a.b <= 54);
  }
});

test("placeLabels: keeps reserved captions clear and gives far labels a leader to their nearest edge", () => {
  const item: LabelInput = { key: "a", px: 100, py: 60, w: 60, h: 18, r: 6 };
  // A band blocks every near position and leaves a narrow corridor for the leader
  const apart = placeLabels([item], 300, 200, [{ l: 0, t: 34, r: 93, b: 86 }, { l: 107, t: 34, r: 300, b: 86 }]).get("a");
  assert.deepEqual(apart, { dx: -30, dy: -46, leader: { x: 0, y: -28 } });
  const sealed = placeLabels([item], 300, 200, [{ l: 0, t: 34, r: 300, b: 52 }, { l: 0, t: 68, r: 300, b: 86 }, { l: 0, t: 50, r: 90, b: 70 }, { l: 110, t: 50, r: 300, b: 70 }]).get("a");
  assert.equal(sealed, null);
  const free = placeLabels([item], 300, 200, [{ l: 107, t: 0, r: 300, b: 200 }]).get("a");
  assert.deepEqual(free, { dx: -70, dy: -9, leader: null });
});

test("placeLabels: a label above or below never spans a neighbouring dot without a leader", () => {
  const pair: LabelInput[] = [{ key: "lit", px: 150, py: 60, w: 80, h: 24, r: 13 }, { key: "amd", px: 168, py: 60, w: 84, h: 24, r: 13 }];
  const placed = placeLabels(pair, 400, 300, [{ l: 0, t: 40, r: 100, b: 80 }, { l: 190, t: 40, r: 400, b: 80 }]);
  for (const i of pair) assert.ok(placed.get(i.key)?.leader, i.key);
});

test("placeLabels: on the phone landing map both crowded signals are labelled, clear of every other dot", () => {
  // Live positions of 2026-12-12 on a 390x432 map, domain -49..122
  const W = 390, H = 432, at = (v: number) => (v + 49) / 171;
  const raw: [string, number, number, number, boolean][] = [["LIT", 50, 100, 81, true], ["AMD", 57, 100, 85, true], ["SOXX", 100, 33, 94, true], ["SOL", 62.5, 0, 80, true],
    ["BTC", 62.6, 24, 60, false], ["GOOGL", 71.4, 100, 112, false], ["MU", 73.3, 100, 50, false], ["SPCX", 77.8, 100, 64, false], ["PAXG", 79, 100, 108, false],
    ["NBIS", 91.3, 100, 54, false], ["8", 100, 100, 92, false], ["ETH", 65.7, 71.4, 48, false], ["NVDA", 76.9, 69.2, 60, false], ["ZEC", 77.8, 71.4, 48, false]];
  const items = raw.map(([key, x, y, w, big]): LabelInput => ({ key, px: at(x) * W, py: (1 - at(y)) * H, w, h: big ? 24 : 18, r: big ? 13 : 7 }));
  const placed = placeLabels(items, W, H, [{ l: 0, t: 0, r: 190, b: 36 }, { l: 0, t: 0, r: 60, b: 230 }]);
  for (const key of ["LIT", "AMD"]) {
    const i = items.find((x) => x.key === key)!, p = placed.get(key);
    assert.ok(p, `${key} has a label`);
    const b = { l: i.px + p.dx, t: i.py + p.dy, r: i.px + p.dx + i.w, b: i.py + p.dy + i.h };
    for (const d of items) if (d.key !== key && p.leader) assert.ok(d.px - d.r >= b.r + 12 || d.px + d.r <= b.l - 12 || d.py - d.r >= b.b + 12 || d.py + d.r <= b.t - 12, `${key} too close to ${d.key}`);
  }
});
