import { test } from "node:test";
import assert from "node:assert/strict";
import { fundingSide, marketClosed, usMarketOpen, oiChange24h } from "./market.ts";

test("usMarketOpen: NY hours, weekdays only, DST-aware", () => {
  assert.equal(usMarketOpen(new Date("2026-12-12T15:00:00Z")), false); // Saturday
  assert.equal(usMarketOpen(new Date("2026-12-14T14:29:00Z")), false); // Mon 09:29 EST
  assert.equal(usMarketOpen(new Date("2026-12-14T14:30:00Z")), true);  // Mon 09:30 EST
  assert.equal(usMarketOpen(new Date("2026-12-14T20:59:00Z")), true);  // Mon 15:59 EST
  assert.equal(usMarketOpen(new Date("2026-12-14T21:00:00Z")), false); // Mon 16:00 EST
  assert.equal(usMarketOpen(new Date("2026-07-06T13:30:00Z")), true);  // Mon 09:30 EDT
});

const H = 3600_000;

test("oiChange24h: compares the latest OI with the sample nearest 24h earlier", () => {
  const s = [{ t: 0, oi: 100 }, { t: 12 * H, oi: 999 }, { t: 24.5 * H, oi: 110 }];
  assert.equal(oiChange24h(s), 10);
});

test("oiChange24h: null without a sample within 1h of 24h ago, or without data", () => {
  assert.equal(oiChange24h([{ t: 0, oi: 100 }, { t: 3 * H, oi: 120 }]), null);
  assert.equal(oiChange24h([]), null);
  assert.equal(oiChange24h([{ t: 0, oi: null }, { t: 24 * H, oi: 50 }]), null);
});

test("fundingSide: neutral around each venue's default rate, a side only well away from it", () => {
  const apr = (v: number) => v / (24 * 365 * 100);
  assert.equal(fundingSide("SOL", apr(10.95)), null);       // main dex default
  assert.equal(fundingSide("xyz:AMD", apr(5.475)), null);   // trade.xyz default
  assert.equal(fundingSide("BTC", apr(2)), null);
  assert.equal(fundingSide("BTC", apr(26)), "long");
  assert.equal(fundingSide("xyz:MAGS", apr(20)), "long");   // neutral on the main dex, not here
  assert.equal(fundingSide("SOL", apr(20)), null);
  assert.equal(fundingSide("LIT", apr(-14)), "short");
  assert.equal(fundingSide("xyz:JPY", 0), null);
  assert.equal(fundingSide(null, apr(50)), null);
  assert.equal(fundingSide("BTC", null), null);
});

test("marketClosed: only HIP-3 stock and commodity perps follow US hours", () => {
  const saturday = new Date("2026-12-12T15:00:00Z"), monday = new Date("2026-12-14T15:00:00Z");
  assert.equal(marketClosed("xyz:NVDA", saturday), true);
  assert.equal(marketClosed("xyz:NVDA", monday), false);
  assert.equal(marketClosed("PAXG", saturday), false); // a commodity, but a main-dex coin
  assert.equal(marketClosed(null, saturday), false);
});
