import type { TransactionSql } from "postgres";
import { db } from "./db.ts";
import { pageAll, getOpenPositions, getTraderPerf, type Asset } from "./centaur.ts";
import { getHlContexts } from "./hyperliquid.ts";
import { sendPendingAlerts, type TopHolder } from "./alerts.ts";
import { daysSince } from "./format.ts";
import { BENCHMARK_SLUGS } from "./outcomes.ts";
import { aggregate, sides, smartRoster, gapDir, SMART_MIN_SCORED, SMART_TOP_PCT, MIN_HOLDERS_STORE } from "./signal.ts";
import { detectEvents, GONE_STREAK, type Action, type Dir, type OpenEvent, type SignalRow } from "./rules.ts";

export type SnapshotResult =
  | { skipped: true }
  | { skipped: false; snapshotId: number; centaurOk: boolean; hlOk: boolean; assets: number; smart: number; actions: Action[]; error: string | null;
      alerts?: { sent: number; skipped?: string; error?: string } };

const num = (v: unknown) => (v == null ? null : Number(v));
const msg = (e: unknown) => String((e as Error)?.message ?? e);

async function fetchCentaur() {
  const positions = await getOpenPositions();
  const perf = await getTraderPerf([...new Set(positions.map((p) => p.traderId))]);
  const roster = smartRoster(perf);
  /** Top traders holding an asset, best record first. Read only when an alert goes out; names are never stored. */
  const top = (assetId: number): TopHolder[] => {
    const held = sides(positions.filter((p) => p.assetId === assetId));
    return perf.filter((t) => roster.has(t.traderId) && held.has(t.traderId))
      .sort((a, b) => (b.median30d ?? 0) - (a.median30d ?? 0))
      .map((t) => ({ name: t.name, direction: held.get(t.traderId)!.direction, days: daysSince(held.get(t.traderId)!.openAt) }));
  };
  return { rows: aggregate(positions, roster), roster: roster.size, rosterIds: [...roster], ranked: perf.length, top };
}

export async function takeSnapshot(trigger: "schedule" | "webhook" | "manual"): Promise<SnapshotResult> {
  // Fetch outside the transaction so a slow upstream does not hold a DB connection
  const [c, h] = await Promise.allSettled([fetchCentaur(), getHlContexts()]);
  const centaurOk = c.status === "fulfilled";
  const hlOk = h.status === "fulfilled";
  const error = [c, h].flatMap((r) => (r.status === "rejected" ? [msg(r.reason)] : [])).join("; ") || null;

  const result = await db().begin(async (tx) => {
    // One snapshot at a time, and at most one per 60s (schedule + webhook can race)
    const [{ locked }] = await tx`select pg_try_advisory_xact_lock(4242) as locked`;
    if (!locked) return { skipped: true } as const;
    if (trigger !== "manual") {
      const recent = await tx`select 1 from snapshots where taken_at > now() - interval '60 seconds' limit 1`;
      if (recent.length) return { skipped: true } as const;
    }

    const params = { smartTopPct: SMART_TOP_PCT, smartMinScored: SMART_MIN_SCORED, minHolders: MIN_HOLDERS_STORE, sample: "YTD", window: "30D",
      ...(centaurOk ? { roster: c.value.roster, ranked: c.value.ranked, smartIds: c.value.rosterIds } : {}) };
    const [{ id }] = await tx<{ id: string }[]>`
      insert into snapshots (trigger, params, centaur_ok, hl_ok, error)
      values (${trigger}, ${tx.json(params)}, ${centaurOk}, ${hlOk}, ${error}) returning id`;
    const snapshotId = Number(id);

    if (centaurOk && c.value.rows.length) {
      await tx`insert into pos_rows ${tx(c.value.rows.map((r) => ({
        snapshot_id: snapshotId, asset_id: r.assetId, smart_longs: r.smartLongs, smart_shorts: r.smartShorts,
        rest_longs: r.restLongs, rest_shorts: r.restShorts, gap: r.gap, price: r.price,
      })))}`;
    }
    if (hlOk) {
      // Keep HL markets paired with a stored asset, plus any asset with an event in the last 8 days
      // so its 1d/7d exit price exists even if it drops below MIN_HOLDERS_STORE, and the markets signals are measured against
      const wanted = new Set((await tx<{ hl_coin: string }[]>`
        select a.hl_coin from pos_rows p join assets a on a.id = p.asset_id
        where p.snapshot_id = ${snapshotId} and a.hl_coin is not null
        union
        select a.hl_coin from divergence_events e join assets a on a.id = e.asset_id
        where e.opened_at > now() - interval '8 days' and a.hl_coin is not null
        union
        select hl_coin from assets where slug in ${tx(BENCHMARK_SLUGS)} and hl_coin is not null`).map((r) => r.hl_coin));
      const rows = h.value.filter((x) => wanted.has(x.coin));
      if (rows.length) {
        await tx`insert into hl_rows ${tx(rows.map((x) => ({
          snapshot_id: snapshotId, coin: x.coin, funding: x.funding, open_interest: x.openInterest,
          mark_px: x.markPx, premium: x.premium, day_ntl_vlm: x.dayNtlVlm,
        })))}`;
      }
    }

    const actions = centaurOk ? await applyEvents(tx, snapshotId, hlOk) : [];
    return { skipped: false, snapshotId, centaurOk, hlOk, assets: centaurOk ? c.value.rows.length : 0,
      smart: centaurOk ? c.value.roster : 0, actions, error } as const;
  });
  // After commit: a rolled-back snapshot must never reach the channel. Alert failures never fail the snapshot.
  if (result.skipped) return result;
  const alerts = await sendPendingAlerts(centaurOk ? c.value.top : undefined).catch((e) => ({ sent: 0, error: msg(e) }));
  return { ...result, alerts };
}

async function applyEvents(tx: TransactionSql, snapshotId: number, hlOk: boolean): Promise<Action[]> {
  const ids = (await tx<{ id: string }[]>`select id from snapshots where centaur_ok order by id desc limit ${GONE_STREAK}`).map((s) => s.id);
  const rows = await tx<{ snapshot_id: string; asset_id: string; gap: string | null; smart_longs: number; smart_shorts: number; rest_longs: number; rest_shorts: number }[]>`
    select snapshot_id, asset_id, gap, smart_longs, smart_shorts, rest_longs, rest_shorts from pos_rows where snapshot_id in ${tx(ids)}`;
  const open = await tx<{ id: string; asset_id: string; direction: Dir; peak_gap: string }[]>`
    select id, asset_id, direction, peak_gap from divergence_events where closed_at is null`;

  const openMap = new Map<number, OpenEvent>(open.map((e) => [Number(e.asset_id), { id: Number(e.id), direction: e.direction, peakGap: Number(e.peak_gap) }]));
  const byKey = new Map(rows.map((r) => [`${r.snapshot_id}:${r.asset_id}`, r]));
  const assetIds = new Set<number>([...rows.map((r) => Number(r.asset_id)), ...openMap.keys()]);
  const history = new Map<number, (SignalRow | null)[]>();
  for (const a of assetIds) {
    history.set(a, ids.map((sid) => {
      const r = byKey.get(`${sid}:${a}`);
      const gap = r ? num(r.gap) : null;
      return r ? { gap, dir: gapDir(gap),
        smartN: r.smart_longs + r.smart_shorts, crowdN: r.rest_longs + r.rest_shorts } : null;
    }));
  }

  const actions = detectEvents(history, openMap);
  for (const a of actions) {
    if (a.kind === "close") {
      await tx`update divergence_events set closed_at = now(), close_reason = ${a.reason} where id = ${a.eventId}`;
    } else if (a.kind === "peak") {
      await tx`update divergence_events set peak_gap = ${a.peakGap} where id = ${a.eventId}`;
    } else {
      const [p] = await tx<{ price: string | null; hl_price: string | null }[]>`
        select r.price, h.mark_px * a.hl_px_mult as hl_price
        from pos_rows r
        left join assets a on a.id = r.asset_id
        left join hl_rows h on h.snapshot_id = r.snapshot_id and h.coin = a.hl_coin
        where r.snapshot_id = ${snapshotId} and r.asset_id = ${a.assetId}`;
      const hlPrice = hlOk ? num(p?.hl_price) : null;
      const price = hlPrice ?? num(p?.price);
      await tx`
        insert into divergence_events (asset_id, direction, opened_snapshot_id, opened_at, open_gap, peak_gap, confidence, entry_price, entry_price_source, flipped_from)
        values (${a.assetId}, ${a.direction}, ${snapshotId}, now(), ${a.gap}, ${a.gap}, ${a.confidence},
                ${price}, ${hlPrice != null ? "hl" : price != null ? "centaur" : null}, ${a.flippedFrom ?? null})`;
    }
  }
  return actions;
}

// Centaur symbol -> Hyperliquid market where the name or the dex differs. PAXG is a commodity to Centaur and a main-dex coin.
const HL_OVERRIDES: Record<string, string> = { XAU: "xyz:GOLD", XAG: "xyz:SILVER", PAXG: "PAXG" };

/** Pure: pick the Hyperliquid market for a Centaur asset. Crypto -> main dex, everything else -> HIP-3 xyz. */
export function mapHlCoin(symbol: string, assetClass: string, hlCoins: Set<string>): [string | null, number] {
  const s = symbol.toUpperCase();
  if (HL_OVERRIDES[s] && hlCoins.has(HL_OVERRIDES[s])) return [HL_OVERRIDES[s], 1];
  if (assetClass === "crypto") {
    if (hlCoins.has(s)) return [s, 1];
    if (hlCoins.has(`k${s}`)) return [`k${s}`, 1 / 1000]; // kPEPE etc. are priced per 1000 units
    return [null, 1];
  }
  return hlCoins.has(`xyz:${s}`) ? [`xyz:${s}`, 1] : [null, 1];
}

/** Daily: upsert all Centaur assets, map them to Hyperliquid markets, prune old snapshots. */
export async function syncAssets() {
  const [assets, hl] = await Promise.all([pageAll<Asset>("/assets"), getHlContexts()]);
  const hlCoins = new Set(hl.map((x) => x.coin));
  const rows = assets.map((a) => {
    const [hl_coin, hl_px_mult] = mapHlCoin(a.symbol, a.assetClass, hlCoins);
    return { id: a.id, symbol: a.symbol, name: a.name, slug: a.slug, asset_class: a.assetClass, logo_url: a.logoUrl, hl_coin, hl_px_mult };
  });
  const sql = db();
  if (rows.length) {
    await sql`
      insert into assets ${sql(rows)}
      on conflict (id) do update set symbol = excluded.symbol, name = excluded.name, slug = excluded.slug,
        asset_class = excluded.asset_class, logo_url = excluded.logo_url, hl_coin = excluded.hl_coin,
        hl_px_mult = excluded.hl_px_mult, updated_at = now()`;
  }
  // Events reference the snapshot they opened on, and the track record reads its funding and prices: keep those.
  // Keep the first one too: it dates the start of tracking.
  await sql`
    delete from snapshots s where taken_at < now() - interval '30 days'
      and s.id <> (select min(id) from snapshots)
      and not exists (select 1 from divergence_events e where e.opened_snapshot_id = s.id)`;
  return { assets: rows.length, mapped: rows.filter((r) => r.hl_coin).length };
}
