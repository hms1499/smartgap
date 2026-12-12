// Telegram channel: alerts for high-confidence signals and one daily digest (SPEC §9).
import type { Sql } from "postgres";
import { db } from "./db.ts";
import { ago, pct, perpLean } from "./format.ts";
import { AGREE } from "./map.ts";
import { describeGap, gapWords, netPct } from "./signal.ts";
import { fundingSide, marketClosed } from "./market.ts";
import { CONF_HIGH, GAP_OPEN, confidence, type Dir } from "./rules.ts";
import { SITE_URL, assetPath } from "./site.ts";

const ALERT_WINDOW_MS = 2 * 3600_000; // never announce an old gap as new (e.g. after a long outage)
const NAMES = 3; // top traders named per side

export type AlertKind = "new" | "flipped" | "firmed";
const HEADER: Record<AlertKind, string> = { new: "🔀 New gap", flipped: "🔁 Flipped", firmed: "🔀 Now high confidence" };

/** Pure: whether an open, unposted signal is worth a post, judged on the latest snapshot. "firmed": it opened on a thin sample and now has enough top traders. */
export function alertKind(e: { flipped: boolean; openedMs: number; openConfidence: string; gap: number | null; smartN: number; crowdN: number }, now: number): AlertKind | null {
  if (e.gap == null || Math.abs(e.gap) < GAP_OPEN || confidence({ gap: e.gap, dir: null, smartN: e.smartN, crowdN: e.crowdN }) !== "high") return null;
  if (e.openConfidence !== "high") return "firmed";
  return now - e.openedMs > ALERT_WINDOW_MS ? null : e.flipped ? "flipped" : "new";
}

export type TopHolder = { name: string; direction: Dir; days: number }; // days since they opened the position

export type AlertInput = {
  symbol: string;
  kind: AlertKind;
  gap: number;
  smartLongs: number; smartShorts: number;
  restLongs: number; restShorts: number;
  fundingApr: number | null;
  fundingSide: Dir | null;
  marketClosed: boolean;
  url: string;
  top?: TopHolder[]; // best record first
};

/** Pure: the channel message for one event. */
export function formatAlert(a: AlertInput): string {
  const restNet = netPct(a.restLongs, a.restShorts);
  const lines = [
    `${HEADER[a.kind]}: ${a.symbol}`,
    describeGap(a.symbol, a.gap, restNet),
    "",
    `Top traders: ${a.smartLongs} long, ${a.smartShorts} short (net ${pct(netPct(a.smartLongs, a.smartShorts))})`,
    `Everyone else: ${a.restLongs} long, ${a.restShorts} short (net ${pct(restNet)})`,
  ];
  if (a.fundingApr != null) {
    const against = a.fundingSide && a.fundingSide !== (a.gap > 0 ? "long" : "short");
    lines.push(a.marketClosed
      ? `Hyperliquid funding: ${pct(a.fundingApr)} a year (US market closed, unreliable)`
      : `Hyperliquid funding: ${pct(a.fundingApr)} a year, ${a.fundingSide ? "perp market " : ""}${perpLean(a.fundingSide)}${against ? ", against the signal" : ""}`);
  }
  const named = (a.gap > 0 ? ["long", "short"] as const : ["short", "long"] as const).flatMap((side) => {
    const on = (a.top ?? []).filter((t) => t.direction === side);
    if (!on.length) return [];
    const names = on.slice(0, NAMES).map((t) => `${t.name.replace(/\s+/g, " ").trim()} (${ago(t.days)})`).join(", ");
    return [`Top traders ${side}: ${names}${on.length > NAMES ? ` and ${on.length - NAMES} more` : ""}`];
  });
  if (named.length) lines.push("", ...named);
  lines.push("", a.url, "Not financial advice.");
  return lines.join("\n");
}

async function sendMessage(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHANNEL;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text, link_preview_options: { is_disabled: true } }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.ok) throw new Error(`Telegram ${res.status} ${body?.description ?? ""}`);
}

export const telegramConfigured = () => !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHANNEL;

/**
 * Post every open signal that qualifies and has not been posted, with the latest snapshot's numbers.
 * Claims each row before sending, so concurrent runs never double-post. `top` names the top traders holding an asset.
 */
export async function sendPendingAlerts(top: (assetId: number) => TopHolder[] = () => [], sql: Sql = db(), send: (text: string) => Promise<void> = sendMessage) {
  if (send === sendMessage && !telegramConfigured()) return { sent: 0, skipped: "telegram not configured" };
  const events = await sql<{
    id: string; asset_id: string; opened_at: Date; confidence: string; slug: string; symbol: string; flipped_from: string | null; hl_coin: string | null;
    gap: string | null; smart_longs: number; smart_shorts: number; rest_longs: number; rest_shorts: number; funding: string | null;
  }[]>`
    select e.id, e.asset_id, e.opened_at, e.confidence, a.slug, a.symbol, a.hl_coin, e.flipped_from, p.gap, p.smart_longs, p.smart_shorts, p.rest_longs, p.rest_shorts, h.funding
    from divergence_events e
    join assets a on a.id = e.asset_id
    join pos_rows p on p.snapshot_id = (select max(id) from snapshots where centaur_ok) and p.asset_id = e.asset_id
    left join hl_rows h on h.snapshot_id = p.snapshot_id and h.coin = a.hl_coin
    where e.alerted_at is null and e.closed_at is null
    order by e.opened_at`;

  let sent = 0;
  const now = Date.now();
  for (const e of events) {
    const gap = e.gap == null ? null : Number(e.gap);
    const kind = alertKind({ flipped: e.flipped_from != null, openedMs: e.opened_at.getTime(), openConfidence: e.confidence, gap,
      smartN: e.smart_longs + e.smart_shorts, crowdN: e.rest_longs + e.rest_shorts }, now);
    if (!kind || gap == null) continue;
    const [claimed] = await sql`update divergence_events set alerted_at = now() where id = ${e.id} and alerted_at is null returning id`;
    if (!claimed) continue;
    try {
      await send(formatAlert({
        symbol: e.symbol, kind, gap,
        smartLongs: e.smart_longs, smartShorts: e.smart_shorts, restLongs: e.rest_longs, restShorts: e.rest_shorts,
        fundingApr: e.funding == null ? null : Number(e.funding) * 24 * 365 * 100,
        fundingSide: fundingSide(e.hl_coin, e.funding == null ? null : Number(e.funding)),
        marketClosed: marketClosed(e.hl_coin, new Date(now)),
        url: SITE_URL + assetPath(e.slug),
        top: top(Number(e.asset_id)),
      }));
      sent++;
    } catch (err) {
      await sql`update divergence_events set alerted_at = null where id = ${e.id}`; // release the claim so the next snapshot retries
      throw err;
    }
  }
  return { sent };
}

type DigestRow = Pick<AlertInput, "symbol" | "smartLongs" | "smartShorts" | "restLongs" | "restShorts"> & { gap: number | null };

/** Pure: the daily message with the three widest high-confidence gaps; null when there is nothing worth saying. */
export function formatDigest(rows: DigestRow[], url: string): string | null {
  const wide = rows
    .flatMap((r) => (r.gap != null && Math.abs(r.gap) >= AGREE
      && confidence({ gap: r.gap, dir: null, smartN: r.smartLongs + r.smartShorts, crowdN: r.restLongs + r.restShorts }) === "high" ? [{ ...r, gap: r.gap }] : []))
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap)).slice(0, 3);
  if (!wide.length) return null;
  return [
    "📍 Widest gaps today", "",
    ...wide.flatMap((r) => [
      `${r.symbol}: top traders ${Math.round(Math.abs(r.gap))} points ${gapWords(r.gap, netPct(r.restLongs, r.restShorts))}`,
      `Top traders ${r.smartLongs} long, ${r.smartShorts} short. Everyone else ${r.restLongs} long, ${r.restShorts} short.`, "",
    ]),
    `Only assets with at least ${CONF_HIGH} top traders.`, url, "Not financial advice.",
  ].join("\n");
}

/** Daily: post the digest, at most once per UTC day, because a schedule can deliver a run twice. */
export async function sendDigest(sql: Sql = db(), send: (text: string) => Promise<void> = sendMessage) {
  if (send === sendMessage && !telegramConfigured()) return { sent: 0, skipped: "telegram not configured" };
  const rows = await sql<{ symbol: string; gap: string | null; smart_longs: number; smart_shorts: number; rest_longs: number; rest_shorts: number }[]>`
    select a.symbol, p.gap, p.smart_longs, p.smart_shorts, p.rest_longs, p.rest_shorts
    from pos_rows p join assets a on a.id = p.asset_id
    where p.snapshot_id = (select max(id) from snapshots where centaur_ok and taken_at > now() - interval '2 hours')`;
  const text = formatDigest(rows.map((r) => ({
    symbol: r.symbol, gap: r.gap == null ? null : Number(r.gap),
    smartLongs: r.smart_longs, smartShorts: r.smart_shorts, restLongs: r.rest_longs, restShorts: r.rest_shorts,
  })), `${SITE_URL}/board`);
  if (!text) return { sent: 0, skipped: "no wide gap in a recent snapshot" };

  const key = `digest:${new Date().toISOString().slice(0, 10)}`;
  const [claimed] = await sql`insert into webhook_receipts (event_id, type) values (${key}, 'digest') on conflict do nothing returning event_id`;
  if (!claimed) return { sent: 0, skipped: "already sent today" };
  try { await send(text); } catch (err) {
    await sql`delete from webhook_receipts where event_id = ${key}`; // release the claim so a manual run can retry
    throw err;
  }
  return { sent: 1 };
}

/** Manual setup check: posts one message to the channel. */
export const sendTestMessage = () => sendMessage("smartgap is connected. High-confidence divergence alerts will appear here.");
