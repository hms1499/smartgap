import { cacheLife } from "next/cache";
import { db } from "./db.ts";
import { confidence, type Confidence, type Dir } from "./rules.ts";
import { netPct, gapDir } from "./signal.ts";
import { fundingSide, usMarketOpen } from "./market.ts";

export type BoardRow = {
  assetId: number;
  slug: string;
  symbol: string;
  name: string;
  assetClass: string;
  logoUrl: string | null;
  smartLongs: number; smartShorts: number; smartNet: number | null;
  restLongs: number; restShorts: number; restNet: number | null;
  gap: number | null;
  dir: Dir | null;
  confidence: Confidence;
  hlCoin: string | null;
  fundingApr: number | null; // percent per year
  fundingSide: Dir | null;   // side the perp market leans to; null near the default rate
  marketClosed: boolean;     // non-crypto perp while US cash market is shut: funding unreliable
  openEvent: boolean;
  spark: [hoursAgo: number, gap: number][]; // last 24h before this snapshot, oldest first
};

export type Board = { takenAt: string | null; rows: BoardRow[]; smartCount: number | null };

export async function getBoard(): Promise<Board> {
  "use cache";
  cacheLife("minutes");
  const sql = db();

  const [snap] = await sql<{ id: string; taken_at: Date; roster: string | null }[]>`
    select id, taken_at, params->>'roster' as roster from snapshots where centaur_ok order by id desc limit 1`;
  if (!snap) return { takenAt: null, rows: [], smartCount: null };

  const rows = await sql<{
    asset_id: string; slug: string; symbol: string; name: string; asset_class: string | null; logo_url: string | null;
    smart_longs: number; smart_shorts: number; rest_longs: number; rest_shorts: number; gap: string | null;
    hl_coin: string | null; funding: string | null; open_event: boolean;
  }[]>`
    select p.asset_id, a.slug, a.symbol, a.name, a.asset_class, a.logo_url,
           p.smart_longs, p.smart_shorts, p.rest_longs, p.rest_shorts, p.gap,
           a.hl_coin, h.funding,
           exists (select 1 from divergence_events e where e.asset_id = p.asset_id and e.closed_at is null) as open_event
    from pos_rows p
    join assets a on a.id = p.asset_id
    left join hl_rows h on h.snapshot_id = p.snapshot_id and h.coin = a.hl_coin
    where p.snapshot_id = ${snap.id}`;

  const spark = await sql<{ asset_id: string; gaps: string[]; hours: string[] }[]>`
    select p.asset_id, array_agg(p.gap order by s.taken_at) as gaps,
           array_agg(round((extract(epoch from ${snap.taken_at}::timestamptz - s.taken_at) / 3600)::numeric, 2) order by s.taken_at) as hours
    from pos_rows p join snapshots s on s.id = p.snapshot_id
    where p.gap is not null and s.taken_at > ${snap.taken_at}::timestamptz - interval '24 hours'
    group by p.asset_id`;
  const sparkBy = new Map(spark.map((s) => [s.asset_id, s.gaps.map((g, i): [number, number] => [Number(s.hours[i]), Number(g)])]));

  const marketOpen = usMarketOpen(new Date());
  const out: BoardRow[] = rows.map((r) => {
    const gap = r.gap == null ? null : Number(r.gap);
    const dir = gapDir(gap);
    const fundingApr = r.funding == null ? null : Number(r.funding) * 24 * 365 * 100;
    const smartN = r.smart_longs + r.smart_shorts;
    const restN = r.rest_longs + r.rest_shorts;
    return {
      assetId: Number(r.asset_id), slug: r.slug, symbol: r.symbol, name: r.name, assetClass: r.asset_class ?? "other", logoUrl: r.logo_url,
      smartLongs: r.smart_longs, smartShorts: r.smart_shorts, smartNet: netPct(r.smart_longs, r.smart_shorts),
      restLongs: r.rest_longs, restShorts: r.rest_shorts, restNet: netPct(r.rest_longs, r.rest_shorts),
      gap, dir,
      confidence: confidence({ gap, dir, smartN, crowdN: restN }),
      hlCoin: r.hl_coin, fundingApr,
      fundingSide: fundingSide(r.hl_coin, r.funding == null ? null : Number(r.funding)),
      marketClosed: r.asset_class !== "crypto" && r.hl_coin != null && !marketOpen,
      openEvent: r.open_event,
      spark: sparkBy.get(r.asset_id) ?? [],
    };
  });

  out.sort((a, b) => Math.abs(b.gap ?? 0) - Math.abs(a.gap ?? 0) || b.smartLongs + b.smartShorts - (a.smartLongs + a.smartShorts));
  return { takenAt: snap.taken_at.toISOString(), rows: out, smartCount: snap.roster == null ? null : Number(snap.roster) };
}
