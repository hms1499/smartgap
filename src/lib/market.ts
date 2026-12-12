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
