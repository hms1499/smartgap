import { test } from "node:test";
import assert from "node:assert/strict";
import { alertKind, formatAlert, formatDigest, type AlertInput } from "./alerts.ts";

const base: AlertInput = {
  symbol: "BTC", kind: "new", gap: -45, smartLongs: 10, smartShorts: 10, restLongs: 74, restShorts: 17,
  fundingApr: 11, fundingSide: null, marketClosed: false, url: "https://example.test",
};

test("formatAlert: new gap, sides, neutral funding, link and disclaimer", () => {
  assert.equal(formatAlert(base), [
    "🔀 New gap: BTC",
    "Top traders are 45 points less bullish on BTC than everyone else.",
    "",
    "Top traders: 10 long, 10 short (net 0%)",
    "Everyone else: 74 long, 17 short (net +63%)",
    "Hyperliquid funding: +11% a year, neutral",
    "",
    "https://example.test",
    "Not financial advice.",
  ].join("\n"));
});

test("formatAlert: flip header, closed-market caveat, no funding line when unlisted", () => {
  const closed = formatAlert({ ...base, kind: "flipped", symbol: "NVDA", gap: 50, fundingApr: -54, marketClosed: true });
  assert.match(closed, /^🔁 Flipped: NVDA/);
  assert.match(closed, /−54% a year \(US market closed, unreliable\)/);
  assert.doesNotMatch(formatAlert({ ...base, fundingApr: null }), /Hyperliquid/);
});

test("formatAlert: says which side the perp market leans to, and when the signal goes against it", () => {
  assert.match(formatAlert({ ...base, fundingApr: 40, fundingSide: "long" }), /\+40% a year, perp market leans long, against the signal/);
  assert.match(formatAlert({ ...base, fundingApr: -20, fundingSide: "short" }), /−20% a year, perp market leans short$/m);
});

test("formatAlert: a gap that gains enough top traders later is not announced as new", () => {
  assert.match(formatAlert({ ...base, kind: "firmed" }), /^🔀 Now high confidence: BTC\n/);
});

test("formatAlert: names up to three top traders a side, the side of the gap first, with the age of each position", () => {
  const top = [
    { name: "Ann", direction: "long" as const, days: 61 }, { name: "Bo\n Li", direction: "short" as const, days: 0 }, { name: "Cy", direction: "short" as const, days: 1 },
    { name: "Di", direction: "short" as const, days: 2 }, { name: "Ed", direction: "short" as const, days: 3 },
  ];
  assert.match(formatAlert({ ...base, top }), /neutral\n\nTop traders short: Bo Li \(today\), Cy \(1 day ago\), Di \(2 days ago\) and 1 more\nTop traders long: Ann \(61 days ago\)\n\nhttps/);
  assert.match(formatAlert({ ...base, gap: 45, top: top.slice(0, 1) }), /\n\nTop traders long: Ann \(61 days ago\)\n\nhttps/);
});

const H = 3600_000, now = Date.parse("2026-12-14T12:00:00Z");
const pending = { flipped: false, openedMs: now - H, openConfidence: "high", gap: -45, smartN: 5, crowdN: 20 };

test("alertKind: new and flipped gaps alert while they are recent", () => {
  assert.equal(alertKind(pending, now), "new");
  assert.equal(alertKind({ ...pending, flipped: true }, now), "flipped");
  assert.equal(alertKind({ ...pending, openedMs: now - 3 * H }, now), null); // an outage must not dump a backlog
});

test("alertKind: a signal that opened on a thin sample alerts once it has enough top traders, however late", () => {
  assert.equal(alertKind({ ...pending, openConfidence: "medium", openedMs: now - 50 * H }, now), "firmed");
});

test("alertKind: silent while the latest gap is narrow, thin or missing", () => {
  assert.equal(alertKind({ ...pending, gap: -39 }, now), null);
  assert.equal(alertKind({ ...pending, smartN: 4 }, now), null);
  assert.equal(alertKind({ ...pending, openConfidence: "medium", smartN: 4 }, now), null);
  assert.equal(alertKind({ ...pending, gap: null }, now), null);
});

const wide = { symbol: "BTC", gap: -38.8, smartLongs: 13, smartShorts: 8, restLongs: 74, restShorts: 17 };

test("formatDigest: the three widest gaps with head counts, leaving out assets where the groups agree", () => {
  const hype = { symbol: "HYPE", gap: 21, smartLongs: 7, smartShorts: 0, restLongs: 26, restShorts: 3 };
  assert.equal(formatDigest([{ ...hype, symbol: "ETH", gap: 6 }, hype, wide], "https://example.test/board"), [
    "📍 Widest gaps today",
    "",
    "BTC: top traders 39 points less bullish",
    "Top traders 13 long, 8 short. Everyone else 74 long, 17 short.",
    "",
    "HYPE: top traders 21 points more bullish",
    "Top traders 7 long, 0 short. Everyone else 26 long, 3 short.",
    "",
    "Only assets with at least 5 top traders.",
    "https://example.test/board",
    "Not financial advice.",
  ].join("\n"));
  assert.equal(formatDigest([wide, wide, wide, { ...wide, symbol: "LAST", gap: 12 }], "u")!.includes("LAST"), false);
});

test("formatDigest: nothing to send when no gap is wide enough or the sample is thin", () => {
  assert.equal(formatDigest([{ ...wide, gap: 9 }, { ...wide, smartLongs: 2, smartShorts: 2 }], "u"), null);
  assert.equal(formatDigest([], "u"), null);
});
