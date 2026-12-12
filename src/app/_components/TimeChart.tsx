import { GAP_OPEN } from "@/lib/rules.ts";
import type { Point } from "@/lib/asset.ts";

const W = 600;

/** Polyline segments, broken at missing values. */
function paths(points: Point[], key: "gap" | "price", y: (v: number) => number, x: (t: number) => number) {
  const out: string[] = [];
  let cur: string[] = [];
  for (const p of points) {
    const v = p[key];
    if (v == null) { if (cur.length > 1) out.push(cur.join(" ")); cur = []; continue; }
    cur.push(`${x(p.t).toFixed(1)},${y(v).toFixed(1)}`);
  }
  if (cur.length > 1) out.push(cur.join(" "));
  return out;
}

const fmtPrice = (v: number) => (v >= 1000 ? v.toLocaleString("en-US", { maximumFractionDigits: 0 }) : v >= 1 ? v.toFixed(2) : v.toPrecision(3));
const fmtTime = (t: number) => new Date(t).toISOString().replace("T", " ").slice(5, 16) + " UTC";

/** Price on top, gap below, sharing one time axis. */
export function TimeChart({ series }: { series: Point[] }) {
  const priced = series.filter((p) => p.price != null).map((p) => p.price!);
  if (series.length < 2) return <p className="text-muted">History starts building after a few snapshots.</p>;
  const t0 = series[0].t, t1 = series.at(-1)!.t;
  const x = (t: number) => ((t - t0) / Math.max(1, t1 - t0)) * W;

  const lo = priced.length ? Math.min(...priced) : 0, hi = priced.length ? Math.max(...priced) : 1;
  const pad = (hi - lo) * 0.1 || hi * 0.01 || 1;
  const yPrice = (v: number) => 4 + (1 - (v - (lo - pad)) / (hi - lo + 2 * pad)) * 112;

  const lastGap = series.findLast((p) => p.gap != null)?.gap ?? null;
  const gaps = series.flatMap((p) => (p.gap == null ? [] : [Math.abs(p.gap)]));
  const gMax = Math.max(GAP_OPEN + 10, ...gaps);
  const yGap = (v: number) => 60 - (v / gMax) * 54;

  return (
    <div>
      <div className="flex justify-between text-sm text-muted"><span>Price</span><span>{priced.length ? `${fmtPrice(lo)} to ${fmtPrice(hi)}` : "no price yet"}</span></div>
      <svg viewBox={`0 0 ${W} 120`} preserveAspectRatio="none" className="mt-1 w-full h-32" role="img" aria-label="Price over time">
        {paths(series, "price", yPrice, x).map((d, i) => (
          <polyline key={i} points={d} fill="none" stroke="var(--color-ink)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <div className="mt-4 flex justify-between text-sm text-muted"><span>Gap, top traders minus everyone else</span><span>{lastGap != null && <>now {lastGap > 0 ? "+" : ""}{Math.round(lastGap)}, </>}dashed: signal threshold ±{GAP_OPEN}</span></div>
      <svg viewBox={`0 0 ${W} 120`} preserveAspectRatio="none" className="mt-1 w-full h-28" role="img" aria-label="Gap over time">
        <line x1={0} x2={W} y1={60} y2={60} stroke="var(--color-rule)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        {[GAP_OPEN, -GAP_OPEN].map((g) => (
          <line key={g} x1={0} x2={W} y1={yGap(g)} y2={yGap(g)} stroke="var(--color-muted)" strokeWidth={1} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        ))}
        {paths(series, "gap", yGap, x).map((d, i) => (
          <polyline key={i} points={d} fill="none" stroke="var(--color-ink)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-sm text-muted"><span>{fmtTime(t0)}</span><span>{fmtTime(t1)}</span></div>
    </div>
  );
}
