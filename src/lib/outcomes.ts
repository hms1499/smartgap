// Forward returns of divergence events (SPEC §3.5, §7.2).
import type { Sql } from "postgres";
import { db } from "./db.ts";
import { signalReturn, type Dir } from "./rules.ts";

export const TOLERANCE_MS = 30 * 60_000; // exit snapshot must be within ±30 min of the target time
export const HORIZONS = [
  { col: "ret_1d", ms: 24 * 3600_000 },
  { col: "ret_7d", ms: 7 * 24 * 3600_000 },
] as const;
// Give up on a horizon this long after its target: no snapshot will appear for it later
const GIVE_UP_MS = 3 * 24 * 3600_000;

// What a signal has to beat. Top traders are compared with the crowd, so an asset is compared with its market.
const BENCHMARK: Record<string, string> = { crypto: "crypto-btc", equities: "equities-sp500" };
export const BENCHMARK_SLUGS = Object.values(BENCHMARK);
export const BENCHMARK_NAME: Record<string, string> = { "crypto-btc": "BTC", "equities-sp500": "the S&P 500" };

/** Slug of the asset a signal is measured against; null when its own move is the result (BTC, the S&P 500, other classes). */
export function benchmarkSlug(assetClass: string | null, slug: string): string | null {
  const b = BENCHMARK[assetClass ?? ""];
  return b && b !== slug ? b : null;
}

const LAUNCH_MS = 30 * 60_000;
/** Found by the first snapshots, so the gap is older than the record: its returns say nothing about a gap opening. */
export const openedAtLaunch = (openedMs: number, startedMs: number) => openedMs <= startedMs + LAUNCH_MS;

/** The priced candidate closest to `target`, or null if none is within the tolerance. */
export function closestQuote<T extends { at: number; price: number | null }>(target: number, candidates: T[], tol = TOLERANCE_MS): T | null {
  let best: T | null = null;
  for (const c of candidates) {
    const d = Math.abs(c.at - target);
    if (c.price == null || d > tol) continue;
    if (!best || d < Math.abs(best.at - target)) best = c;
  }
  return best;
}

/** Past the horizon plus tolerance: a null return from here on means missing, not pending. */
export const isDue = (openedMs: number, horizonMs: number, now = Date.now()) => now > openedMs + horizonMs + TOLERANCE_MS;

/** Hit rate (return > 0) and median over the known returns; nulls are excluded, never counted as 0. */
export function summarize(returns: (number | null)[]) {
  const xs = returns.filter((r): r is number => r != null).sort((a, b) => a - b);
  const n = xs.length;
  const hits = xs.filter((r) => r > 0).length;
  const median = n === 0 ? null : n % 2 ? xs[(n - 1) / 2] : (xs[n / 2 - 1] + xs[n / 2]) / 2;
  return { n, hits, hitRate: n ? hits / n : null, median };
}

type Due = {
  id: string; asset_id: string; slug: string; asset_class: string | null; direction: Dir; opened_at: Date; opened_snapshot_id: string;
  entry_price: string; entry_price_source: string; hl_coin: string | null; hl_px_mult: string;
};
const num = (v: string | null | undefined) => (v == null ? null : Number(v));

/** Hourly: fill ret_1d / ret_7d for events whose horizon has passed. Every price comes from the entry's source only. */
export async function computeOutcomes(sql: Sql = db(), now = Date.now()) {
  let updated = 0, missing = 0;
  const benchmarks = new Map((await sql<{ id: string; slug: string; hl_coin: string | null }[]>`
    select id, slug, hl_coin from assets where slug in ${sql(BENCHMARK_SLUGS)}`).map((b) => [b.slug, b]));

  for (const h of HORIZONS) {
    const due = await sql<Due[]>`
      select e.id, e.asset_id, a.slug, a.asset_class, e.direction, e.opened_at, e.opened_snapshot_id, e.entry_price, e.entry_price_source, a.hl_coin, a.hl_px_mult
      from divergence_events e join assets a on a.id = e.asset_id
      where ${sql(h.col)} is null and e.entry_price is not null
        and e.opened_at < ${new Date(now - h.ms - TOLERANCE_MS)}
        and e.opened_at > ${new Date(now - h.ms - GIVE_UP_MS)}`;

    for (const e of due) {
      const target = e.opened_at.getTime() + h.ms;
      const from = new Date(target - TOLERANCE_MS), to = new Date(target + TOLERANCE_MS);
      const against = benchmarkSlug(e.asset_class, e.slug), m = against ? benchmarks.get(against) : undefined;
      // The opening snapshot plus the exit candidates, each with the market's price at the same moment
      const rows = e.entry_price_source === "hl"
        ? await sql<{ id: string; at: Date; price: string | null; market: string | null }[]>`
            select s.id, s.taken_at as at, p.mark_px * ${e.hl_px_mult} as price, m.mark_px as market
            from snapshots s
            left join hl_rows p on p.snapshot_id = s.id and p.coin = ${e.hl_coin}
            left join hl_rows m on m.snapshot_id = s.id and m.coin = ${m?.hl_coin ?? null}
            where s.id = ${e.opened_snapshot_id} or s.taken_at between ${from} and ${to}`
        : await sql<{ id: string; at: Date; price: string | null; market: string | null }[]>`
            select s.id, s.taken_at as at, p.price, m.price as market
            from snapshots s
            left join pos_rows p on p.snapshot_id = s.id and p.asset_id = ${e.asset_id}
            left join pos_rows m on m.snapshot_id = s.id and m.asset_id = ${m?.id ?? null}
            where s.id = ${e.opened_snapshot_id} or s.taken_at between ${from} and ${to}`;

      // Without the market's price a candidate cannot be compared, so it counts as unpriced
      const exit = closestQuote(target, rows.map((r) => ({ at: r.at.getTime(), price: against && r.market == null ? null : num(r.price), market: num(r.market) })));
      const opened = rows.find((r) => r.id === e.opened_snapshot_id);
      const ret = signalReturn(e.direction, Number(e.entry_price), exit?.price ?? null, against ? { entry: num(opened?.market), exit: exit?.market ?? null } : null);
      if (ret == null) { missing++; continue; }
      await sql`update divergence_events set ${sql({ [h.col]: Math.round(ret * 100) / 100 })} where id = ${e.id}`;
      updated++;
    }
  }
  return { updated, missing };
}

/** Below this many scored signals a hit rate is noise (SPEC §3.5). */
export const MIN_SAMPLE = 20;
