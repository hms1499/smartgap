import type { Dir } from "./rules.ts";

// shortcut: ignores NYSE holidays and half days; upgrade with a holiday table if equity funding labels matter on those days.
/** True during US cash-market hours (Mon–Fri 09:30–16:00 New York time). */
export function usMarketOpen(now: Date): boolean {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" })
      .formatToParts(now).map((p) => [p.type, p.value]),
  );
  if (parts.weekday === "Sat" || parts.weekday === "Sun") return false;
  const mins = Number(parts.hour) * 60 + Number(parts.minute);
  return mins >= 9 * 60 + 30 && mins < 16 * 60;
}

/** HIP-3 stock and commodity perps trade on while the US cash market is shut, and their funding drifts. Main-dex coins never close. */
export const marketClosed = (coin: string | null, now: Date) => !!coin?.startsWith("xyz:") && !usMarketOpen(now);

const DAY = 24 * 3600_000;

/** Pure: % change in OI vs the sample closest to 24h before the latest, if one exists within ±1h. */
export function oiChange24h(samples: { t: number; oi: number | null }[]): number | null {
  const valid = samples.filter((s): s is { t: number; oi: number } => s.oi != null && s.oi > 0);
  const last = valid.at(-1);
  if (!last) return null;
  let best: { d: number; oi: number } | null = null;
  for (const s of valid) {
    const d = Math.abs(s.t - (last.t - DAY));
    if (d <= 3600_000 && (!best || d < best.d)) best = { d, oi: s.oi };
  }
  return best ? ((last.oi - best.oi) / best.oi) * 100 : null;
}

// Hourly funding when the perp trades at its oracle price: 0.01% per 8 hours, halved by trade.xyz (SPEC §3.6)
const NEUTRAL_MAIN = 0.0000125, NEUTRAL_XYZ = NEUTRAL_MAIN / 2;

/**
 * The side the perp market leans to, judged by funding. Null when unlisted, unknown or near the venue's default rate:
 * longs pay that rate in a balanced market, so a positive number alone says nothing.
 */
export function fundingSide(coin: string | null, hourly: number | null): Dir | null {
  if (coin == null || hourly == null) return null;
  return hourly < 0 ? "short" : hourly > 2 * (coin.startsWith("xyz:") ? NEUTRAL_XYZ : NEUTRAL_MAIN) ? "long" : null;
}
