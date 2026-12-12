import { test } from "node:test";
import assert from "node:assert/strict";
import { formatAlert, type AlertInput } from "./alerts.ts";

const base: AlertInput = {
  symbol: "BTC", flipped: false, gap: -45, smartLongs: 10, smartShorts: 10, restLongs: 74, restShorts: 17,
  fundingApr: 11, marketClosed: false, url: "https://example.test",
};

test("formatAlert: new gap, sides, funding against the signal, link and disclaimer", () => {
  assert.equal(formatAlert(base), [
    "🔀 New gap: BTC",
    "Top traders are 45 points less bullish on BTC than everyone else.",
    "",
    "Top traders: 10 long, 10 short (net 0%)",
    "Everyone else: 74 long, 17 short (net +63%)",
    "Hyperliquid funding: +11% a year, signal runs against funding",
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
