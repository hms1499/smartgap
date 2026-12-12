// Geometry of the depth map (DESIGN.md): everyone else's net position across, top traders' up, gap as depth.
// Pure functions only; DepthMap and the gap scales draw what these return.
import { GAP_CLOSE, GAP_OPEN } from "./rules.ts";

export const AGREE = 10; // |gap| below this reads as agreement (land)
export type Depth = "land" | "shoal" | "shelf" | "deep";

/** Depth step of a gap. The outer two steps are the signal's close and open thresholds. */
export function depth(gap: number | null): Depth | null {
  if (gap == null) return null;
  const g = Math.abs(gap);
  return g >= GAP_OPEN ? "deep" : g >= GAP_CLOSE ? "shelf" : g >= AGREE ? "shoal" : "land";
}

/** Shared x and y range, so the agreement line stays the diagonal. The headroom above +100 holds labels. */
export function mapDomain(values: number[]): [number, number] {
  if (!values.length) return [-112, 122];
  const lo = Math.max(-112, Math.min(...values) - 16), hi = Math.min(122, Math.max(...values) + 22);
  return hi - lo >= 120 ? [lo, hi] : [Math.max(-112, hi - 120), hi];
}

export type Plotted = { smartNet: number | null; restNet: number | null };
export type Mark<T> = { key: string; x: number; y: number; rows: T[] };

/** One mark per position; assets standing on the same point share a mark. Rows missing a side are left out. */
export function groupMarks<T extends Plotted>(rows: T[]): Mark<T>[] {
  const marks = new Map<string, Mark<T>>();
  for (const r of rows) {
    if (r.restNet == null || r.smartNet == null) continue;
    const key = `${Math.round(r.restNet)}:${Math.round(r.smartNet)}`;
    const m = marks.get(key);
    if (m) m.rows.push(r);
    else marks.set(key, { key, x: r.restNet, y: r.smartNet, rows: [r] });
  }
  return [...marks.values()];
}

export type LabelInput = { key: string; px: number; py: number; w: number; h: number; r: number };
/** Label box's top-left and, when it sits apart, where its leader line ends. Both relative to the dot's centre. */
export type Placed = { dx: number; dy: number; leader: { x: number; y: number } | null };
export type Box = { l: number; t: number; r: number; b: number };

const CLEAR = 12; // a label's far end, and every side of a label on a leader, keep this distance from other dots
const hits = (a: Box, b: Box) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

// Sampled, not exact: labels are at least 18px tall, so eight steps along a short leader cannot skip one
const crosses = (o: LabelInput, to: { x: number; y: number }, b: Box) =>
  [1, 2, 3, 4, 5, 6, 7, 8].some((k) => { const x = o.px + (to.x * k) / 9, y = o.py + (to.y * k) / 9; return x > b.l && x < b.r && y > b.t && y < b.b; });

/**
 * Greedy label placement, first input first: beside the dot, then above or below, then further out on a leader line.
 * A label above or below its dot may not also span a neighbour: it would read as the neighbour's.
 * A label that fits nowhere gets null and shows on hover only. `reserved` boxes (fixed captions) stay clear.
 */
export function placeLabels(items: LabelInput[], width: number, height: number, reserved: Box[] = []): Map<string, Placed | null> {
  const dots = items.map((i) => ({ key: i.key, l: i.px - i.r, r: i.px + i.r, t: i.py - i.r, b: i.py + i.r }));
  const taken: Box[] = [...reserved];
  const out = new Map<string, Placed | null>();
  for (const i of items) {
    const side = i.r + 4;
    const near: Placed[] = [
      { dx: side, dy: -i.h / 2, leader: null },
      { dx: -side - i.w, dy: -i.h / 2, leader: null },
      ...[-i.r - i.h, i.r].flatMap((dy) => [-i.w / 2, 0, -i.w].map((dx) => ({ dx, dy, leader: null }))),
    ];
    // Lead away from the nearest neighbour, so two labels in a crowd fan out instead of blocking each other
    const next = items.filter((o) => o !== i).sort((a, b) => Math.hypot(a.px - i.px, a.py - i.py) - Math.hypot(b.px - i.px, b.py - i.py))[0];
    const away = next && next.px > i.px ? [-i.w - 4, -i.w / 2, 4] : next ? [4, -i.w / 2, -i.w - 4] : [-i.w / 2, 4, -i.w - 4];
    const far: Placed[] = [1, 2, 3].flatMap((n) => [-i.r - i.h * (n + 1) - 4, i.r + i.h * n + 4].flatMap((dy) => away.map((dx) => ({ dx, dy, leader: { x: Math.max(dx, Math.min(dx + i.w, 0)), y: dy < 0 ? dy + i.h : dy } }))));
    const others = dots.filter((d) => d.key !== i.key);
    const ambiguous = (b: Box) => others.some((d) => d.r > b.l && d.l < b.r && d.b > b.t - i.h && d.t < b.b + i.h);
    const nearOther = (b: Box) => others.some((d) => hits({ l: b.l - CLEAR, t: b.t - CLEAR, r: b.r + CLEAR, b: b.b + CLEAR }, d));
    const tight = (b: Box, side: number) => others.some((d) => Math.sign(d.l - i.px) === side && hits({ ...b, l: b.l - CLEAR, r: b.r + CLEAR }, d));
    const fit = [...near, ...far].find(({ dx, dy, leader }) => {
      const box = { l: i.px + dx, t: i.py + dy, r: i.px + dx + i.w, b: i.py + dy + i.h };
      const beside = dy === -i.h / 2;
      return box.l >= 2 && box.t >= 2 && box.r <= width - 2 && box.b <= height - 2
        && !taken.some((t) => hits(box, t) || (leader && crosses(i, leader, t))) && !others.some((d) => hits(box, d))
        && (leader ? !nearOther(box) : beside ? !tight(box, Math.sign(dx)) : !ambiguous(box));
    });
    if (fit) taken.push({ l: i.px + fit.dx, t: i.py + fit.dy, r: i.px + fit.dx + i.w, b: i.py + fit.dy + i.h });
    out.set(i.key, fit ?? null);
  }
  return out;
}
