import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregate, bySide, smartRoster, gapDir, netPct, describeGap, gapWords, leaning, sides, type Pos, type TraderPerf } from "./signal.ts";
import { mapHlCoin } from "./snapshot.ts";
import { GAP_OPEN } from "./rules.ts";

test("smartRoster: top 20% of eligible traders by 30D median", () => {
  const perf: TraderPerf[] = Array.from({ length: 10 }, (_, i) => ({ traderId: i, median30d: i, scored30d: 10 }));
  perf.push({ traderId: 99, median30d: 1000, scored30d: 3 }); // not enough scored positions
  perf.push({ traderId: 98, median30d: null, scored30d: 50 });
  assert.deepEqual([...smartRoster(perf)].sort(), [8, 9]);
});

const pos = (traderId: number, direction: "long" | "short", assetId = 1, currentPrice: number | null = 100, quoteSymbol = "USDT"): Pos =>
  ({ traderId, assetId, direction, currentPrice, quoteSymbol });

test("aggregate: one vote per trader, hedged traders skipped, gap = smart - rest", () => {
  const smart = new Set([1, 2]);
  const rows = aggregate([
    pos(1, "long"), pos(1, "long"),   // smart long (counted once)
    pos(2, "long"), pos(2, "short"),  // smart hedged -> skipped
    pos(3, "short"), pos(4, "short"), pos(5, "short"), pos(6, "long"),
  ], smart);
  assert.equal(rows.length, 1);
  const r = rows[0];
  assert.deepEqual([r.smartLongs, r.smartShorts, r.restLongs, r.restShorts], [1, 0, 1, 3]);
  assert.equal(r.gap, 150); // 100 - (-50)
  assert.equal(r.price, 100);
});

test("aggregate: drops assets under MIN_HOLDERS_STORE, gap null when a side is empty, USD price only", () => {
  assert.deepEqual(aggregate([pos(1, "long"), pos(2, "long")], new Set()), []);
  const [r] = aggregate([1, 2, 3, 4, 5].map((t) => pos(t, "long", 7, 5, "CAD")), new Set());
  assert.equal(r.gap, null);
  assert.equal(r.price, null);
});

test("gapDir and netPct", () => {
  assert.equal(gapDir(-38.8), "short");
  assert.equal(gapDir(12), "long");
  assert.equal(gapDir(0), null);
  assert.equal(gapDir(null), null);
  assert.equal(netPct(0, 0), null);
  assert.equal(netPct(3, 1), 50);
});

test("mapHlCoin: crypto -> main dex (k* scaled), others -> xyz, overrides", () => {
  const coins = new Set(["BTC", "kPEPE", "SOL", "xyz:NVDA", "xyz:GOLD"]);
  assert.deepEqual(mapHlCoin("btc", "crypto", coins), ["BTC", 1]);
  assert.deepEqual(mapHlCoin("PEPE", "crypto", coins), ["kPEPE", 1 / 1000]);
  assert.deepEqual(mapHlCoin("NVDA", "equities", coins), ["xyz:NVDA", 1]);
  assert.deepEqual(mapHlCoin("SOL", "equities", coins), [null, 1]); // no cross-class collisions
  assert.deepEqual(mapHlCoin("XAU", "commodities", coins), ["xyz:GOLD", 1]);
  assert.deepEqual(mapHlCoin("ZZZ", "crypto", coins), [null, 1]);
  assert.deepEqual(mapHlCoin("PAXG", "commodities", new Set(["PAXG"])), ["PAXG", 1]); // a commodity to Centaur, a main-dex coin to Hyperliquid
});

test("describeGap: wording follows the gap sign and the crowd's side", () => {
  assert.equal(describeGap("BTC", -38.8, 63), "Top traders are 39 points less bullish on BTC than everyone else.");
  assert.equal(describeGap("SOL", -62, -10), "Top traders are 62 points more bearish on SOL than everyone else.");
  assert.equal(describeGap("MU", 27, 70), "Top traders are 27 points more bullish on MU than everyone else.");
  assert.equal(describeGap("ANT", 22, -10), "Top traders are 22 points less bearish on ANT than everyone else.");
});

test("describeGap: rounds the magnitude, so -62.5 reads 63 like the ruler and the table", () => {
  assert.match(describeGap("SOL", -62.5, 63), /are 63 points/);
});

test("leaning: words for a net position, and two groups a signal apart never read the same", () => {
  assert.deepEqual([0, 19, -20, 33, 62.5, -99, 100, -100].map(leaning),
    ["split", "split", "leaning short", "leaning long", "mostly long", "mostly short", "all long", "all short"]);
  for (let net = -100; net + GAP_OPEN <= 100; net++) assert.notEqual(leaning(net), leaning(net + GAP_OPEN), `${net}`);
});

test("gapWords: top traders against everyone else; null without a gap", () => {
  assert.equal(gapWords(-63, 62.5), "less bullish");
  assert.equal(gapWords(-50, 10), "less bullish");
  assert.equal(gapWords(-22, -11), "more bearish");
  assert.equal(gapWords(22, -10), "less bearish");
  assert.equal(gapWords(50, 50), "more bullish");
  assert.equal(gapWords(null, 50), null);
});

test("sides: each trader's net side with their newest position on it; hedged traders skipped", () => {
  const at = (traderId: number, direction: "long" | "short", openAt: string) => ({ ...pos(traderId, direction), openAt });
  const got = sides([
    at(1, "short", "2026-12-08T00:00:00Z"), at(1, "short", "2026-12-10T00:00:00Z"), at(1, "long", "2026-12-11T00:00:00Z"),
    at(2, "long", "2026-01-01T00:00:00Z"), at(3, "long", "2026-12-01T00:00:00Z"), at(3, "short", "2026-12-02T00:00:00Z"),
  ]);
  assert.deepEqual([...got], [
    [1, { direction: "short", openAt: "2026-12-10T00:00:00Z" }],
    [2, { direction: "long", openAt: "2026-01-01T00:00:00Z" }],
  ]);
});

test("bySide: the side of the gap first, three names each, the rest as a count, empty sides left out", () => {
  const t = (name: string, direction: "long" | "short") => ({ name, direction });
  const holders = [t("Ann", "long"), t("Bo", "short"), t("Cy", "short"), t("Di", "short"), t("Ed", "short")];
  assert.deepEqual(bySide(holders, "short"), [
    { side: "short", shown: [t("Bo", "short"), t("Cy", "short"), t("Di", "short")], more: 1 },
    { side: "long", shown: [t("Ann", "long")], more: 0 },
  ]);
  assert.deepEqual(bySide(holders.slice(0, 1), "short").map((g) => g.side), ["long"]);
  assert.deepEqual(bySide([], "long"), []);
});

test("describeGap: under 10 points the groups agree, as on the board, so no points are claimed", () => {
  assert.equal(describeGap("META", 0, 100), "Top traders and everyone else agree on META.");
  assert.equal(describeGap("NVDA", -8, 77), "Top traders and everyone else agree on NVDA.");
  assert.match(describeGap("QQQ", -10, 7), /are 10 points less bullish on QQQ/);
});
