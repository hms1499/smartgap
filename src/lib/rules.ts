// Business rules from SPEC §3. Pure functions only: no I/O here.

export const GAP_OPEN = 40;   // pp, open an event at |gap| >= this
export const GAP_CLOSE = 25;  // pp, close below this (hysteresis)
export const OPEN_STREAK = 2; // consecutive qualifying snapshots to open
export const GONE_STREAK = 3; // consecutive missing snapshots to close
export const CONF_HIGH = 5;   // calibrated 2026-12-12: only ~11 assets have >=5 smart holders
export const CONF_MEDIUM = 3;

export type Confidence = "high" | "medium" | "low";
export type Dir = "long" | "short";

// Minimal row shape the rules need (derived from pos_rows)
export type SignalRow = {
  gap: number | null; // smart net% - rest net%
  dir: Dir | null;    // sign of gap: smart more bullish (long) or more bearish (short) than the rest
  smartN: number;
  crowdN: number;
};

export type OpenEvent = { id: number; direction: Dir; peakGap: number };

export type Action =
  | { kind: "open"; assetId: number; direction: Dir; gap: number; confidence: Confidence; flippedFrom?: number }
  | { kind: "close"; assetId: number; eventId: number; reason: "gap_closed" | "flipped" | "disappeared" }
  | { kind: "peak"; assetId: number; eventId: number; peakGap: number };

export function confidence(r: SignalRow): Confidence {
  const n = Math.min(r.smartN, r.crowdN);
  return n >= CONF_HIGH ? "high" : n >= CONF_MEDIUM ? "medium" : "low";
}

function qualifies(r: SignalRow | null | undefined): r is SignalRow & { gap: number; dir: Dir } {
  return !!r && r.gap != null && r.dir != null && Math.abs(r.gap) >= GAP_OPEN && confidence(r) !== "low";
}

/**
 * history: per asset, rows of the latest successful snapshots, newest first (null = asset absent).
 * Every asset that has an open event must be present in history.
 */
export function detectEvents(history: Map<number, (SignalRow | null)[]>, open: Map<number, OpenEvent>): Action[] {
  const actions: Action[] = [];
  for (const [assetId, rows] of history) {
    const cur = rows[0];
    const ev = open.get(assetId);

    if (ev) {
      if (!cur) {
        if (rows.length >= GONE_STREAK && rows.slice(0, GONE_STREAK).every((r) => !r)) {
          actions.push({ kind: "close", assetId, eventId: ev.id, reason: "disappeared" });
        }
      } else if (cur.dir && cur.dir !== ev.direction) {
        actions.push({ kind: "close", assetId, eventId: ev.id, reason: "flipped" });
        if (qualifies(cur)) {
          actions.push({ kind: "open", assetId, direction: cur.dir, gap: Math.abs(cur.gap), confidence: confidence(cur), flippedFrom: ev.id });
        }
      } else if (cur.gap == null || Math.abs(cur.gap) < GAP_CLOSE) {
        actions.push({ kind: "close", assetId, eventId: ev.id, reason: "gap_closed" });
      } else if (Math.abs(cur.gap) > ev.peakGap) {
        actions.push({ kind: "peak", assetId, eventId: ev.id, peakGap: Math.abs(cur.gap) });
      }
      continue;
    }

    const streak = rows.slice(0, OPEN_STREAK);
    if (streak.length === OPEN_STREAK && streak.every(qualifies) && streak.every((r) => r!.dir === cur!.dir)) {
      const c = cur as SignalRow & { gap: number; dir: Dir };
      actions.push({ kind: "open", assetId, direction: c.dir, gap: Math.abs(c.gap), confidence: confidence(c) });
    }
  }
  return actions;
}

const change = (entry: number | null, exit: number | null) => (entry == null || exit == null || entry <= 0 ? null : ((exit - entry) / entry) * 100);

/**
 * The asset's move in the signal's direction, in percent, minus the market's move when one is given.
 * null when a price is missing (never 0), and when the asset's price has not moved at all: a closed market froze it.
 */
export function signalReturn(direction: Dir, entry: number | null, exit: number | null, market: { entry: number | null; exit: number | null } | null = null): number | null {
  const own = change(entry, exit), base = market ? change(market.entry, market.exit) : 0;
  if (own == null || own === 0 || base == null) return null;
  return direction === "long" ? own - base : base - own;
}
