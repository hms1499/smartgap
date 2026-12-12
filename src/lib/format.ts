// Display formatting shared by every page. Missing values render as "n/a", never 0.
import type { Dir } from "./rules.ts";

const MINUS = "−";
const sign = (v: number) => (v > 0 ? "+" : v < 0 ? MINUS : "");

/** Signed number, e.g. +39 or −62. */
export const signed = (v: number | null, digits = 0) => (v == null ? "n/a" : `${sign(round(v, digits))}${Math.abs(v).toFixed(digits)}`);

/** Signed percent, e.g. +24% or −1.25%. */
export const pct = (v: number | null, digits = 0) => (v == null ? "n/a" : `${signed(v, digits)}%`);

/** Compact dollars, e.g. $2.2B */
export const usd = (v: number | null) =>
  (v == null ? "n/a" : v.toLocaleString("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }));

export const daysSince = (iso: string, now = Date.now()) => Math.max(0, Math.floor((now - Date.parse(iso)) / 86_400_000));
export const ago = (days: number) => (days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"} ago`);

const round = (v: number, digits: number) => Number(v.toFixed(digits));

/** "12 Dec 03:04 UTC" */
export const utc = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" }).replace(",", "") + " UTC";

/** "12 December" or "12 December 2026" */
export const longDate = (iso: string, year = false) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(year && { year: "numeric" }), timeZone: "UTC" });

export const ASSET_CLASS: Record<string, string> = { crypto: "crypto", equities: "stock", commodities: "commodity", fx: "fx", other: "other" };
export const CLOSE_REASON: Record<string, string> = { gap_closed: "gap narrowed", flipped: "flipped", disappeared: "dropped out" };

/** What funding says about the perp market, e.g. "leans long". */
export const perpLean = (side: Dir | null) => (side ? `leans ${side}` : "neutral");

/** Text colour for a side or a signed value. */
export function tone(v: Dir | number | null | undefined) {
  if (v === "long" || (typeof v === "number" && v > 0)) return "text-long";
  if (v === "short" || (typeof v === "number" && v < 0)) return "text-short";
  return "text-muted";
}
