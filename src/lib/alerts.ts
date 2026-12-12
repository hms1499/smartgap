// Telegram channel alerts for high-confidence divergence events (SPEC §9).
import type { Sql } from "postgres";
import { db } from "./db.ts";
import { pct, perpLean } from "./format.ts";
import { describeGap, netPct } from "./signal.ts";
import { fundingSide, usMarketOpen } from "./market.ts";
import type { Dir } from "./rules.ts";
import { SITE_URL, assetPath } from "./site.ts";

const ALERT_WINDOW = "2 hours"; // never post a backlog of old events (e.g. after a long outage)

export type AlertInput = {
  symbol: string;
  flipped: boolean;
  gap: number;
  smartLongs: number; smartShorts: number;
  restLongs: number; restShorts: number;
  fundingApr: number | null;
  fundingSide: Dir | null;
  marketClosed: boolean;
  url: string;
};

/** Pure: the channel message for one event. */
export function formatAlert(a: AlertInput): string {
  const restNet = netPct(a.restLongs, a.restShorts);
  const lines = [
    `${a.flipped ? "🔁 Flipped" : "🔀 New gap"}: ${a.symbol}`,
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

/** Post every recent, unalerted high-confidence event. Claims each row before sending so concurrent runs never double-post. */
export async function sendPendingAlerts(sql: Sql = db(), send: (text: string) => Promise<void> = sendMessage) {
  if (send === sendMessage && !telegramConfigured()) return { sent: 0, skipped: "telegram not configured" };
  const events = await sql<{
    id: string; asset_id: string; slug: string; symbol: string; asset_class: string | null; flipped_from: string | null; hl_coin: string | null;
    gap: string; smart_longs: number; smart_shorts: number; rest_longs: number; rest_shorts: number; funding: string | null;
  }[]>`
    select e.id, e.asset_id, a.slug, a.symbol, a.asset_class, a.hl_coin, e.flipped_from, p.gap, p.smart_longs, p.smart_shorts, p.rest_longs, p.rest_shorts, h.funding
    from divergence_events e
    join assets a on a.id = e.asset_id
    join pos_rows p on p.snapshot_id = e.opened_snapshot_id and p.asset_id = e.asset_id
    left join hl_rows h on h.snapshot_id = e.opened_snapshot_id and h.coin = a.hl_coin
    where e.confidence = 'high' and e.alerted_at is null and e.closed_at is null
      and e.opened_at > now() - ${ALERT_WINDOW}::interval
    order by e.opened_at`;

  let sent = 0;
  const open = usMarketOpen(new Date());
  for (const e of events) {
    const [claimed] = await sql`update divergence_events set alerted_at = now() where id = ${e.id} and alerted_at is null returning id`;
    if (!claimed) continue;
    try {
      await send(formatAlert({
        symbol: e.symbol, flipped: e.flipped_from != null, gap: Number(e.gap),
        smartLongs: e.smart_longs, smartShorts: e.smart_shorts, restLongs: e.rest_longs, restShorts: e.rest_shorts,
        fundingApr: e.funding == null ? null : Number(e.funding) * 24 * 365 * 100,
        fundingSide: fundingSide(e.hl_coin, e.funding == null ? null : Number(e.funding)),
        marketClosed: e.asset_class !== "crypto" && !open,
        url: SITE_URL + assetPath(e.slug),
      }));
      sent++;
    } catch (err) {
      await sql`update divergence_events set alerted_at = null where id = ${e.id}`; // release the claim so the next snapshot retries
      throw err;
    }
  }
  return { sent };
}

/** Manual setup check: posts one message to the channel. */
export const sendTestMessage = () => sendMessage("smartgap is connected. High-confidence divergence alerts will appear here.");
