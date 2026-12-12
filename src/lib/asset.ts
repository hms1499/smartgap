// Data for /assets/[slug] (SPEC §8). DB history + live Centaur holders and posts, each cached for minutes.
import { cacheLife } from "next/cache";
import { db } from "./db.ts";
import { centaur, getOpenPositions, getTraderPerf, type TraderInfo } from "./centaur.ts";
import { confidence, type Confidence, type Dir } from "./rules.ts";
import { daysSince } from "./format.ts";
import { gapDir, netPct, sides } from "./signal.ts";
import { fundingSide, marketClosed, oiChange24h } from "./market.ts";
import { HORIZONS, isDue } from "./outcomes.ts";

export type Point = { t: number; gap: number | null; price: number | null };

export type AssetPage = {
  id: number; slug: string; symbol: string; name: string; assetClass: string; hlCoin: string | null;
  latest: {
    takenAt: string; gap: number | null; dir: Dir | null; confidence: Confidence;
    smartLongs: number; smartShorts: number; smartNet: number | null;
    restLongs: number; restShorts: number; restNet: number | null;
  } | null;
  hl: { fundingApr: number | null; fundingSide: Dir | null; oiUsd: number | null; oiChange24h: number | null; markPx: number | null; marketClosed: boolean } | null;
  series: Point[];
  priceSource: "hl" | "centaur";
  events: { id: number; direction: Dir; openedAt: string; closedAt: string | null; closeReason: string | null; openGap: number; peakGap: number; confidence: string; ret1d: number | null; ret7d: number | null; ret1dDue: boolean; ret7dDue: boolean }[];
};

const n = (v: unknown) => (v == null ? null : Number(v));

export async function getAssetPage(slug: string): Promise<AssetPage | null> {
  "use cache";
  cacheLife("minutes");
  const sql = db();
  const [a] = await sql<{ id: string; slug: string; symbol: string; name: string; asset_class: string | null; hl_coin: string | null; hl_px_mult: string }[]>`
    select id, slug, symbol, name, asset_class, hl_coin, hl_px_mult from assets where slug = ${slug}`;
  if (!a) return null;
  const id = Number(a.id);

  const rows = await sql<{
    taken_at: Date; gap: string | null; smart_longs: number | null; smart_shorts: number | null; rest_longs: number | null; rest_shorts: number | null;
    price: string | null; mark_px: string | null; funding: string | null; open_interest: string | null;
  }[]>`
    select s.taken_at, p.gap, p.smart_longs, p.smart_shorts, p.rest_longs, p.rest_shorts, p.price,
           h.mark_px, h.funding, h.open_interest
    from snapshots s
    left join pos_rows p on p.snapshot_id = s.id and p.asset_id = ${id}
    left join hl_rows h on h.snapshot_id = s.id and h.coin = ${a.hl_coin}
    where s.centaur_ok and s.taken_at > now() - interval '7 days'
    order by s.id`;

  const mult = Number(a.hl_px_mult);
  const priceSource = a.hl_coin ? "hl" : "centaur";
  const series: Point[] = rows.map((r) => ({
    t: r.taken_at.getTime(),
    gap: n(r.gap),
    price: priceSource === "hl" ? (r.mark_px == null ? null : Number(r.mark_px) * mult) : n(r.price),
  }));

  const last = rows.at(-1);
  const latest = last && last.smart_longs != null ? (() => {
    const gap = n(last.gap);
    const smartN = last.smart_longs! + last.smart_shorts!, restN = last.rest_longs! + last.rest_shorts!;
    return {
      takenAt: last.taken_at.toISOString(), gap, dir: gapDir(gap) as Dir | null,
      confidence: confidence({ gap, dir: gapDir(gap), smartN, crowdN: restN }),
      smartLongs: last.smart_longs!, smartShorts: last.smart_shorts!, smartNet: netPct(last.smart_longs!, last.smart_shorts!),
      restLongs: last.rest_longs!, restShorts: last.rest_shorts!, restNet: netPct(last.rest_longs!, last.rest_shorts!),
    };
  })() : null;

  const hl = a.hl_coin && last ? {
    fundingApr: last.funding == null ? null : Number(last.funding) * 24 * 365 * 100,
    fundingSide: fundingSide(a.hl_coin, n(last.funding)),
    // Units and mark price share the market's own scale (k* coins count in thousands), so no hl_px_mult here
    oiUsd: last.open_interest == null || last.mark_px == null ? null : Number(last.open_interest) * Number(last.mark_px),
    oiChange24h: oiChange24h(rows.map((r) => ({ t: r.taken_at.getTime(), oi: n(r.open_interest) }))),
    markPx: last.mark_px == null ? null : Number(last.mark_px) * mult,
    marketClosed: marketClosed(a.hl_coin, new Date()),
  } : null;

  const events = (await sql<{
    id: string; direction: Dir; opened_at: Date; closed_at: Date | null; close_reason: string | null;
    open_gap: string; peak_gap: string; confidence: string; ret_1d: string | null; ret_7d: string | null;
  }[]>`
    select id, direction, opened_at, closed_at, close_reason, open_gap, peak_gap, confidence, ret_1d, ret_7d
    from divergence_events where asset_id = ${id} order by opened_at desc limit 20`).map((e) => ({
    id: Number(e.id), direction: e.direction, openedAt: e.opened_at.toISOString(), closedAt: e.closed_at?.toISOString() ?? null,
    closeReason: e.close_reason, openGap: Number(e.open_gap), peakGap: Number(e.peak_gap), confidence: e.confidence,
    ret1d: n(e.ret_1d), ret7d: n(e.ret_7d),
    ret1dDue: isDue(e.opened_at.getTime(), HORIZONS[0].ms),
    ret7dDue: isDue(e.opened_at.getTime(), HORIZONS[1].ms),
  }));

  return { id, slug: a.slug, symbol: a.symbol, name: a.name, assetClass: a.asset_class ?? "other", hlCoin: a.hl_coin, latest, hl, series, priceSource, events };
}

export type Holder = TraderInfo & { direction: Dir; days: number; isTop: boolean }; // days since they opened the position
export type Holders = { holders: Holder[]; rosterKnown: boolean };

/** Live holders from Centaur, marked against the latest snapshot's top-trader roster. */
export async function getAssetHolders(id: number): Promise<Holders> {
  "use cache";
  cacheLife("minutes");
  const [positions, [snap]] = await Promise.all([
    getOpenPositions({ assetIds: id }),
    db()<{ smart_ids: number[] | null }[]>`select params->'smartIds' as smart_ids from snapshots where centaur_ok order by id desc limit 1`,
  ]);
  const rosterKnown = Array.isArray(snap?.smart_ids); // snapshots before 2026-12-12 04:00 UTC did not record it
  const top = new Set(snap?.smart_ids ?? []);
  const held = sides(positions);
  if (!held.size) return { holders: [], rosterKnown };
  const info = await getTraderPerf([...held.keys()]);
  const holders = info
    .flatMap((t) => {
      const h = held.get(t.traderId);
      return h ? [{ ...t, direction: h.direction, days: daysSince(h.openAt), isTop: top.has(t.traderId) }] : [];
    })
    .sort((x, y) => Number(y.isTop) - Number(x.isTop) || (y.median30d ?? -Infinity) - (x.median30d ?? -Infinity));
  return { holders, rosterKnown };
}

export type Post = { id: string; writtenAt: string; url: string | null; platform: string; trader: string; directions: Dir[] };

/** Latest trade posts on the asset. Links only: post text is never stored or shown. */
export async function getAssetPosts(id: number): Promise<Post[]> {
  "use cache";
  cacheLife("minutes");
  const feed = await centaur<{ results: {
    id: string; writtenAt: string; source: { platform: string; url: string | null };
    trader: { name: string }; events: { direction: Dir; assetId: number }[];
  }[] }>("/feed", { assetIds: id, kinds: "trade", limit: 10 });
  return feed.results.map((g) => ({
    id: g.id, writtenAt: g.writtenAt, url: g.source.url, platform: g.source.platform, trader: g.trader.name,
    directions: [...new Set(g.events.filter((e) => e.assetId === id).map((e) => e.direction))],
  }));
}
