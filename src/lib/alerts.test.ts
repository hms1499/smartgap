import { test } from "node:test";
import assert from "node:assert/strict";
import { formatAlert, type AlertInput } from "./alerts.ts";

const base: AlertInput = {
  symbol: "BTC", flipped: false, gap: -45, smartLongs: 10, smartShorts: 10, restLongs: 74, restShorts: 17,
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
  const closed = formatAlert({ ...base, flipped: true, symbol: "NVDA", gap: 50, fundingApr: -54, marketClosed: true });
  assert.match(closed, /^🔁 Flipped: NVDA/);
  assert.match(closed, /−54% a year \(US market closed, unreliable\)/);
  assert.doesNotMatch(formatAlert({ ...base, fundingApr: null }), /Hyperliquid/);
});

test("formatAlert: says which side the perp market leans to, and when the signal goes against it", () => {
  assert.match(formatAlert({ ...base, fundingApr: 40, fundingSide: "long" }), /\+40% a year, perp market leans long, against the signal/);
  assert.match(formatAlert({ ...base, fundingApr: -20, fundingSide: "short" }), /−20% a year, perp market leans short$/m);
});
