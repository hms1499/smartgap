"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { AssetPage, Point } from "@/lib/asset.ts";
import { signed, utc } from "@/lib/format.ts";
import { AGREE } from "@/lib/map.ts";
import { GAP_CLOSE, GAP_OPEN } from "@/lib/rules.ts";
import { SideMark } from "../ui/Value.tsx";

const PRICE_H = 176, SPLIT = 30, GAP_H = 152, AXIS_H = 24, RIGHT = 62;
const H = PRICE_H + SPLIT + GAP_H + AXIS_H;
const GAP_TOP = PRICE_H + SPLIT;

/** Polyline point lists, broken at missing values. */
function paths(points: Point[], key: "gap" | "price", x: (t: number) => number, y: (v: number) => number) {
  const out: string[][] = [[]];
  for (const p of points) {
    const v = p[key];
    if (v == null) out.push([]);
    else out.at(-1)!.push(`${x(p.t).toFixed(1)},${y(v).toFixed(1)}`);
  }
  return out.filter((s) => s.length > 1).map((s) => s.join(" "));
}

const fmtPrice = (v: number) => (v >= 1000 ? v.toLocaleString("en-US", { maximumFractionDigits: 0 }) : v >= 1 ? v.toFixed(2) : v.toPrecision(3));
const fmtTime = (t: number) => utc(new Date(t).toISOString());

/** Price above, gap below, one time axis. Point, touch or use the arrow keys to read any snapshot. */
export function HistoryChart({ series, events }: { series: Point[]; events: AssetPage["events"] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(760);
  const [at, setAt] = useState<number | null>(null);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  if (series.length < 2) return <p className="text-muted">History appears after two snapshots.</p>;

  const last = series.length - 1, i = Math.min(at ?? last, last), p = series[i];
  const t0 = series[0].t, t1 = series[last].t, W = Math.max(120, width - RIGHT);
  const x = (t: number) => ((t - t0) / (t1 - t0)) * W;

  const prices = series.flatMap((s) => (s.price == null ? [] : [s.price]));
  const lo = prices.length ? Math.min(...prices) : 0, hi = prices.length ? Math.max(...prices) : 1;
  const pad = (hi - lo) * 0.08 || hi * 0.01 || 1;
  const yPrice = (v: number) => 8 + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * (PRICE_H - 16);

  const gMax = Math.max(GAP_OPEN + 20, ...series.map((s) => Math.abs(s.gap ?? 0) + 10));
  const yGap = (v: number) => GAP_TOP + (1 - (v + gMax) / (2 * gMax)) * GAP_H;
  const bands = [[gMax, "fill-deep"], [GAP_OPEN, "fill-shelf"], [GAP_CLOSE, "fill-shoal"], [AGREE, "fill-sand"]] as const;

  const opened = events.filter((e) => Date.parse(e.openedAt) >= t0 && Date.parse(e.openedAt) <= t1);
  const times = (W > 520 ? [0, 1 / 3, 2 / 3, 1] : [0, 1]).map((f) => t0 + f * (t1 - t0));

  const point = (e: PointerEvent<SVGSVGElement>) => {
    const t = t0 + ((e.clientX - e.currentTarget.getBoundingClientRect().left) / W) * (t1 - t0);
    let best = 0;
    series.forEach((s, k) => { if (Math.abs(s.t - t) < Math.abs(series[best].t - t)) best = k; });
    setAt(best);
  };
  const key = (e: KeyboardEvent) => {
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1, PageDown: i - 8, PageUp: i + 8, Home: 0, End: last }[e.key];
    if (to == null) return;
    e.preventDefault();
    setAt(Math.max(0, Math.min(last, to)));
  };
  const price = p.price == null ? "no price" : fmtPrice(p.price), gap = p.gap == null ? "n/a" : signed(p.gap);

  return (
    <div ref={ref}>
      <dl className="mb-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-2"><dt className="text-muted">{at == null ? "Latest" : "At"}</dt><dd>{fmtTime(p.t)}</dd></div>
        <div className="flex gap-2"><dt className="text-muted">Price</dt><dd className="font-semibold">{price}</dd></div>
        <div className="flex gap-2"><dt className="text-muted">Gap</dt><dd className="font-semibold">{gap}</dd></div>
      </dl>
      <svg width="100%" height={H} className="block touch-pan-y cursor-crosshair select-none text-micro"
        role="slider" tabIndex={0} aria-label="History, one step per snapshot" aria-valuemin={0} aria-valuemax={last} aria-valuenow={i}
        aria-valuetext={`${fmtTime(p.t)}, price ${price}, gap ${gap}`}
        onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}>
        {prices.length > 0 && [hi, (hi + lo) / 2, lo].map((v, k) => (
          <g key={k}>
            <line x2={W} y1={yPrice(v)} y2={yPrice(v)} stroke="var(--color-rule)" />
            <text x={W + 8} y={yPrice(v) + 4} className="fill-muted">{fmtPrice(v)}</text>
          </g>
        ))}
        {paths(series, "price", x, yPrice).map((d, k) => <polyline key={k} points={d} fill="none" stroke="var(--color-ink)" strokeWidth={2} strokeLinejoin="round" />)}

        <text x={0} y={GAP_TOP - 8} className="fill-muted">Gap in points. A signal opens past ±{GAP_OPEN}.</text>
        {bands.map(([g, fill]) => <rect key={g} width={W} y={yGap(g)} height={yGap(-g) - yGap(g)} className={fill} />)}
        {[GAP_OPEN, -GAP_OPEN].map((g) => <line key={g} x2={W} y1={yGap(g)} y2={yGap(g)} stroke="var(--color-contour)" strokeWidth={1.5} />)}
        {[GAP_OPEN, 0, -GAP_OPEN].map((g) => <text key={g} x={W + 8} y={yGap(g) + 4} className="fill-muted">{signed(g)}</text>)}
        {paths(series, "gap", x, yGap).map((d, k) => <polyline key={k} points={d} fill="none" stroke="var(--color-ink)" strokeWidth={2.25} strokeLinejoin="round" />)}

        {opened.map((e) => {
          const ex = x(Date.parse(e.openedAt)), end = ex > W - 110;
          return (
            <g key={e.id}>
              <path d={`M${ex} 0V${PRICE_H}M${ex} ${GAP_TOP}v${GAP_H}`} stroke="var(--color-signal)" strokeWidth={1.5} />
              <svg x={ex + (end ? -16 : 6)} y={2.5} width={10} height={10}><SideMark dir={e.direction} className="" /></svg>
              <text x={ex + (end ? -20 : 20)} y={12} textAnchor={end ? "end" : "start"} className="fill-signal font-semibold">{e.direction === "long" ? "Long" : "Short"} signal opened</text>
            </g>
          );
        })}
        {times.map((t, k) => (
          <text key={k} x={x(t)} y={H - 6} textAnchor={k === 0 ? "start" : k === times.length - 1 ? "end" : "middle"} className="fill-muted">{fmtTime(t).replace(" UTC", "")}</text>
        ))}

        {at != null && <line x1={x(p.t)} x2={x(p.t)} y2={GAP_TOP + GAP_H} stroke="var(--color-ink)" strokeWidth={1} />}
        {p.price != null && <circle cx={x(p.t)} cy={yPrice(p.price)} r={4.5} fill="var(--color-ink)" stroke="var(--color-paper)" strokeWidth={2} />}
        {p.gap != null && <circle cx={x(p.t)} cy={yGap(p.gap)} r={4.5} fill="var(--color-ink)" stroke="var(--color-paper)" strokeWidth={2} />}
      </svg>
    </div>
  );
}
