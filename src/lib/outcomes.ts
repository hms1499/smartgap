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

/** Price of the priced candidate closest to `target`, or null if none is within the tolerance. */
export function closestPrice(target: number, candidates: { at: number; price: number | null }[], tol = TOLERANCE_MS): number | null {
  let best: { d: number; price: number } | null = null;
  for (const c of candidates) {
    const d = Math.abs(c.at - target);
    if (c.price == null || d > tol) continue;
    if (!best || d < best.d) best = { d, price: c.price };
  }
  return best?.price ?? null;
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

type Due = { id: string; asset_id: string; direction: Dir; opened_at: Date; entry_price: string; entry_price_source: string; hl_coin: string | null; hl_px_mult: string };

/** Hourly: fill ret_1d / ret_7d for events whose horizon has passed. Exit price comes from the entry's source only. */
export async function computeOutcomes(sql: Sql = db(), now = Date.now()) {
  let updated = 0, missing = 0;

  for (const h of HORIZONS) {
    const due = await sql<Due[]>`
      select e.id, e.asset_id, e.direction, e.opened_at, e.entry_price, e.entry_price_source, a.hl_coin, a.hl_px_mult
      from divergence_events e join assets a on a.id = e.asset_id
      where ${sql(h.col)} is null and e.entry_price is not null
        and e.opened_at < ${new Date(now - h.ms - TOLERANCE_MS)}
        and e.opened_at > ${new Date(now - h.ms - GIVE_UP_MS)}`;

    for (const e of due) {
      const target = e.opened_at.getTime() + h.ms;
      const from = new Date(target - TOLERANCE_MS), to = new Date(target + TOLERANCE_MS);
      const rows = e.entry_price_source === "hl"
        ? await sql<{ at: Date; price: string | null }[]>`
            select s.taken_at as at, hr.mark_px * ${e.hl_px_mult} as price
            from snapshots s left join hl_rows hr on hr.snapshot_id = s.id and hr.coin = ${e.hl_coin}
            where s.taken_at between ${from} and ${to}`
        : await sql<{ at: Date; price: string | null }[]>`
            select s.taken_at as at, p.price
            from snapshots s left join pos_rows p on p.snapshot_id = s.id and p.asset_id = ${e.asset_id}
            where s.taken_at between ${from} and ${to}`;

      const exit = closestPrice(target, rows.map((r) => ({ at: r.at.getTime(), price: r.price == null ? null : Number(r.price) })));
      const ret = signalReturn(e.direction, Number(e.entry_price), exit);
      if (ret == null) { missing++; continue; }
      await sql`update divergence_events set ${sql({ [h.col]: Math.round(ret * 100) / 100 })} where id = ${e.id}`;
      updated++;
    }
  }
  return { updated, missing };
}

/** Below this many scored signals a hit rate is noise (SPEC §3.5). */
export const MIN_SAMPLE = 20;
