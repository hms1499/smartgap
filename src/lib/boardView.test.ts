import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_FILTERS, filterRows, mostHeldSignal, sortRows } from "./boardView.ts";

const row = (symbol: string, o: object = {}) => ({
  symbol, assetClass: "crypto", hlCoin: symbol as string | null, confidence: "high" as "high" | "medium" | "low",
  gap: 0 as number | null, smartLongs: 1, smartShorts: 0, restLongs: 1, restShorts: 0, fundingApr: 0 as number | null, ...o,
});
const rows = [
  row("BTC", { gap: -39, fundingApr: 11 }),
  row("SOXX", { gap: -67, assetClass: "equities", hlCoin: null, fundingApr: null, confidence: "medium" }),
  row("ENA", { gap: null, confidence: "low", fundingApr: -4 }),
];
const names = (r: { symbol: string }[]) => r.map((x) => x.symbol);

test("filterRows: thin samples hidden by default; class and Hyperliquid filters combine", () => {
  assert.deepEqual(names(filterRows(rows, DEFAULT_FILTERS)), ["BTC", "SOXX"]);
  assert.deepEqual(names(filterRows(rows, { cls: "all", hlOnly: true, thin: true })), ["BTC", "ENA"]);
  assert.deepEqual(names(filterRows(rows, { cls: "equities", hlOnly: true, thin: true })), []);
});

test("sortRows: gap sorts by size, missing values last both ways, input untouched", () => {
  assert.deepEqual(names(sortRows(rows, { key: "gap", desc: true })), ["SOXX", "BTC", "ENA"]);
  assert.deepEqual(names(sortRows(rows, { key: "gap", desc: false })), ["BTC", "SOXX", "ENA"]);
  assert.deepEqual(names(sortRows(rows, { key: "funding", desc: false })), ["ENA", "BTC", "SOXX"]);
  assert.deepEqual(names(sortRows(rows, { key: "symbol", desc: false })), ["BTC", "ENA", "SOXX"]);
  assert.deepEqual(names(rows), ["BTC", "SOXX", "ENA"]);
});

test("mostHeldSignal: the open signal with the most holders, not the widest; undefined when none is open", () => {
  const open = { openEvent: true, smartNet: 0, restNet: 60 };
  const list = [
    { ...row("SOXX", { gap: -67, smartLongs: 2, smartShorts: 1, restLongs: 3 }), ...open },
    { ...row("SOL", { gap: -63, smartLongs: 2, smartShorts: 2, restLongs: 13, restShorts: 3 }), ...open },
    { ...row("BTC", { smartLongs: 13, restLongs: 74 }), ...open, openEvent: false },
    { ...row("GONE", { smartLongs: 99 }), ...open, smartNet: null },
  ];
  assert.equal(mostHeldSignal(list)?.symbol, "SOL");
  assert.equal(mostHeldSignal(list.slice(2)), undefined);
});
