// Data for /track-record (SPEC §8): every divergence event with its outcome.
import { cacheLife } from "next/cache";
import { db } from "./db.ts";
import type { Dir } from "./rules.ts";
import { fundingSide } from "./market.ts";
import { HORIZONS, isDue, openedAtLaunch } from "./outcomes.ts";

export type TrackEvent = {
  id: number; assetId: number; slug: string; symbol: string; direction: Dir;
  openedAt: string; closedAt: string | null; closeReason: string | null;
  openGap: number; peakGap: number; confidence: string;
  posted: boolean;   // at open; a signal posted later would claim a return that came before the post
  atLaunch: boolean; // the gap is older than the record: listed, never counted
  contrarian: boolean | null; // signal went against the side funding leaned to at open; null if neutral or unlisted
  ret1d: number | null; ret7d: number | null; ret1dDue: boolean; ret7dDue: boolean;
};

export async function getTrackRecord(): Promise<{ startedAt: string | null; events: TrackEvent[] }> {
  "use cache";
  cacheLife("minutes");
  const sql = db();
  const [{ started }] = await sql<{ started: Date | null }[]>`select min(taken_at) as started from snapshots`;
  const rows = await sql<{
    id: string; asset_id: string; slug: string; symbol: string; direction: Dir; opened_at: Date; closed_at: Date | null; close_reason: string | null;
    open_gap: string; peak_gap: string; confidence: string; alerted_at: Date | null; hl_coin: string | null; funding: string | null; ret_1d: string | null; ret_7d: string | null;
  }[]>`
    select e.id, e.asset_id, a.slug, a.symbol, e.direction, e.opened_at, e.closed_at, e.close_reason, e.open_gap, e.peak_gap,
           e.confidence, e.alerted_at, a.hl_coin, h.funding, e.ret_1d, e.ret_7d
    from divergence_events e
    join assets a on a.id = e.asset_id
    left join hl_rows h on h.snapshot_id = e.opened_snapshot_id and h.coin = a.hl_coin
    order by e.opened_at desc`;
  return {
    startedAt: started?.toISOString() ?? null,
    events: rows.map((r) => {
      const side = fundingSide(r.hl_coin, r.funding == null ? null : Number(r.funding));
      return {
        id: Number(r.id), assetId: Number(r.asset_id), slug: r.slug, symbol: r.symbol, direction: r.direction,
        openedAt: r.opened_at.toISOString(), closedAt: r.closed_at?.toISOString() ?? null, closeReason: r.close_reason,
        openGap: Number(r.open_gap), peakGap: Number(r.peak_gap), confidence: r.confidence, posted: r.alerted_at != null && r.confidence === "high",
        atLaunch: started != null && openedAtLaunch(r.opened_at.getTime(), started.getTime()),
        contrarian: side && side !== r.direction,
        ret1d: r.ret_1d == null ? null : Number(r.ret_1d), ret7d: r.ret_7d == null ? null : Number(r.ret_7d),
        ret1dDue: isDue(r.opened_at.getTime(), HORIZONS[0].ms), ret7dDue: isDue(r.opened_at.getTime(), HORIZONS[1].ms),
      };
    }),
  };
}
