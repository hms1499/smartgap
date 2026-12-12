// Self-computed positioning signal (SPEC §3). Pure functions only.
import { AGREE } from "./map.ts";

export const SMART_MIN_SCORED = 10; // min scored 30D positions to be ranked
export const SMART_TOP_PCT = 20;    // top X% by 30D median return = "smart"
export const MIN_HOLDERS_STORE = 5; // skip assets with fewer distinct holders

export type TraderPerf = { traderId: number; median30d: number | null; scored30d: number };
export type Pos = { traderId: number; assetId: number; direction: "long" | "short"; currentPrice: number | null; quoteSymbol: string | null };

export type AssetAgg = {
  assetId: number;
  smartLongs: number; smartShorts: number;
  restLongs: number; restShorts: number;
  gap: number | null; // smartNetPct - restNetPct, null if a side has no holders
  price: number | null;
};

/** Top SMART_TOP_PCT% of traders with enough scored positions, by 30D median return. */
export function smartRoster(perf: TraderPerf[]): Set<number> {
  const ranked = perf
    .filter((p) => p.median30d != null && p.scored30d >= SMART_MIN_SCORED)
    .sort((a, b) => b.median30d! - a.median30d!);
  const k = Math.ceil((ranked.length * SMART_TOP_PCT) / 100);
  return new Set(ranked.slice(0, k).map((p) => p.traderId));
}

export const netPct = (l: number, s: number) => (l + s === 0 ? null : ((l - s) / (l + s)) * 100);

const USD_QUOTES = new Set(["USD", "USDT", "USDC"]);

/** One vote per trader per asset: the trader's net direction (hedged traders are skipped). */
export function aggregate(positions: Pos[], smart: Set<number>): AssetAgg[] {
  const votes = new Map<number, Map<number, number>>(); // asset -> trader -> net (+long/-short)
  const prices = new Map<number, number>();
  for (const p of positions) {
    const t = votes.get(p.assetId) ?? new Map<number, number>();
    t.set(p.traderId, (t.get(p.traderId) ?? 0) + (p.direction === "long" ? 1 : -1));
    votes.set(p.assetId, t);
    if (p.currentPrice != null && USD_QUOTES.has(p.quoteSymbol ?? "") && !prices.has(p.assetId)) prices.set(p.assetId, p.currentPrice);
  }

  const out: AssetAgg[] = [];
  for (const [assetId, traders] of votes) {
    const a = { smartLongs: 0, smartShorts: 0, restLongs: 0, restShorts: 0 };
    for (const [traderId, net] of traders) {
      if (net === 0) continue;
      const side = smart.has(traderId) ? "smart" : "rest";
      a[`${side}${net > 0 ? "Longs" : "Shorts"}`]++;
    }
    if (a.smartLongs + a.smartShorts + a.restLongs + a.restShorts < MIN_HOLDERS_STORE) continue;
    const s = netPct(a.smartLongs, a.smartShorts);
    const r = netPct(a.restLongs, a.restShorts);
    out.push({ assetId, ...a, gap: s == null || r == null ? null : Math.round((s - r) * 100) / 100, price: prices.get(assetId) ?? null });
  }
  return out;
}

/** Each trader's net side, with when they opened their newest position on it. Hedged traders are skipped, as in aggregate. */
export function sides(positions: { traderId: number; direction: "long" | "short"; openAt: string }[]) {
  const net = new Map<number, number>();
  for (const p of positions) net.set(p.traderId, (net.get(p.traderId) ?? 0) + (p.direction === "long" ? 1 : -1));
  const out = new Map<number, { direction: "long" | "short"; openAt: string }>();
  for (const { traderId, direction, openAt } of positions) {
    const n = net.get(traderId)!;
    if (n === 0 || direction !== (n > 0 ? "long" : "short")) continue;
    const seen = out.get(traderId);
    if (!seen || openAt > seen.openAt) out.set(traderId, { direction, openAt });
  }
  return out;
}

/** Who to name when the groups disagree: the gap's side first, up to three a side in the order given, the rest as a count. */
export function bySide<T extends { direction: "long" | "short" }>(holders: T[], first: "long" | "short") {
  return ([first, first === "long" ? "short" : "long"] as const).flatMap((side) => {
    const on = holders.filter((h) => h.direction === side);
    return on.length ? [{ side, shown: on.slice(0, 3), more: Math.max(0, on.length - 3) }] : [];
  });
}

/** Signal direction = sign of the gap, null when flat or unknown. */
export const gapDir = (gap: number | null) => (gap == null || gap === 0 ? null : gap > 0 ? "long" : "short");

/** How top traders differ from everyone else, e.g. "less bullish". */
export function gapWords(gap: number, restNet: number | null): string;
export function gapWords(gap: number | null, restNet: number | null): string | null;
export function gapWords(gap: number | null, restNet: number | null): string | null {
  if (gap == null) return null;
  const rest = restNet ?? 0;
  return gap < 0 ? (rest > 0 ? "less bullish" : "more bearish") : rest < 0 ? "less bearish" : "more bullish";
}

/** Plain-language gap, e.g. "Top traders are 39 points less bullish on BTC than everyone else." Under AGREE points the groups agree. */
export function describeGap(symbol: string, gap: number, restNet: number | null): string {
  if (Math.abs(gap) < AGREE) return `Top traders and everyone else agree on ${symbol}.`;
  return `Top traders are ${Math.round(Math.abs(gap))} points ${gapWords(gap, restNet)} on ${symbol} than everyone else.`;
}

/** A net position in words. Each step is at most GAP_OPEN wide, so the two sides of a signal never read the same. */
export function leaning(net: number): string {
  const n = Math.abs(net);
  if (n < 20) return "split";
  return `${n < 60 ? "leaning" : n < 100 ? "mostly" : "all"} ${net > 0 ? "long" : "short"}`;
}
