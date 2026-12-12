"use client";
import { ArrowDown, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { BoardRow } from "@/lib/board.ts";
import { pct, signed } from "@/lib/format.ts";
import { AGREE, depth, groupMarks, mapDomain, placeLabels, type Box, type Depth, type Mark } from "@/lib/map.ts";
import { GAP_CLOSE, GAP_OPEN } from "@/lib/rules.ts";
import { leaning } from "@/lib/signal.ts";
import { assetPath } from "@/lib/site.ts";
import { SideMark } from "../ui/Value.tsx";

export type MapRow = Pick<BoardRow, "assetId" | "slug" | "symbol" | "smartNet" | "restNet" | "smartLongs" | "smartShorts" | "restLongs" | "restShorts" | "gap" | "dir" | "openEvent">;

const DOT = 5, HIT = 13, CARD_W = 284, CORNER_W = 190, AXIS_W = 220, EXPLAIN_H = 34;
const TINT: Record<Depth, string> = { land: "var(--color-sand)", shoal: "var(--color-shoal)", shelf: "var(--color-shelf)", deep: "var(--color-deep)" };
/** Side marks on water need an outline: green and red are about 2:1 on `deep`. */
const MAP_MARK = "size-3 overflow-visible stroke-paper stroke-[3] [paint-order:stroke] [stroke-linejoin:round]";
/** Knocks contour lines out from behind a label, as printed charts do. */
const knockout = (c: string) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => `${x}px ${y}px 0 ${c}`).join(",");
const labelText = (m: Mark<MapRow>): [string, string] => (m.rows.length > 2 ? [`${m.rows.length} assets`, Math.abs(m.y - m.x) < AGREE ? "agree" : signed(m.rows[0].gap)] : [m.rows.map((r) => r.symbol).join(", "), signed(m.rows[0].gap)]);
let ctx: CanvasRenderingContext2D | null = null;
/** Drawn width of a label; estimated on the server, where no font can be measured. */
function labelWidth(name: string, gap: string, px: number, font?: string) {
  if (!font) return (name.length * 0.72 + gap.length * 0.62 + 0.4) * px + 4;
  ctx ??= document.createElement("canvas").getContext("2d")!;
  const w = (weight: number, text: string) => { ctx!.font = `${weight} ${px}px ${font}`; return ctx!.measureText(text).width; };
  return w(700, name) + w(400, ` ${gap}`) + 4;
}
const explanation = (m: Mark<MapRow>) => [`Everyone else is ${leaning(m.x)},`, `top traders are ${leaning(m.y)}`];
const isOpen = (m: Mark<MapRow>) => m.rows.some((r) => r.openEvent);

/**
 * Every asset at (everyone else's net, top traders' net). The diagonal strip is agreement; water deepens with the gap.
 * `domainRows` fixes the scale so filtering never moves a mark. `sink` plays the landing page's one entrance, when the map scrolls into view.
 * `explain` names the asset whose label also says what its position means.
 */
export function DepthMap({ rows, domainRows = rows, active = null, onActive, sink = false, explain = null, className = "" }: {
  rows: MapRow[]; domainRows?: MapRow[]; active?: number | null; onActive?: (id: number | null) => void; sink?: boolean; explain?: number | null; className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number; font: string } | null>(null); // null until measured: labels wait on small screens
  const [card, setCard] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current!;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight, font: getComputedStyle(el).fontFamily });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts.ready.then(measure); // label widths change when the web font arrives
    return () => ro.disconnect();
  }, []);

  // Null (no script yet, or already in view) draws the final positions; armed waits on the strip for the scroll
  const [entrance, setEntrance] = useState<"armed" | "run" | null>(null);
  useEffect(() => {
    if (!sink) return;
    const io = new IntersectionObserver(([e]) => setEntrance((p) => (e.isIntersecting ? p && "run" : p ?? "armed")), { threshold: 0.4 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [sink]);

  const { w: W, h: H } = size ?? { w: 1120, h: 440 };
  const [lo, hi] = mapDomain(domainRows.flatMap((r) => (r.smartNet == null || r.restNet == null ? [] : [r.smartNet, r.restNet])));
  const fx = (v: number) => (v - lo) / (hi - lo);
  const explained = (m: Mark<MapRow>) => m.rows.some((r) => r.assetId === explain);
  const marks = groupMarks(rows).sort((a, b) => Number(explained(b)) - Number(explained(a)) || Number(isOpen(b)) - Number(isOpen(a)) || Math.abs(b.y - b.x) - Math.abs(a.y - a.x));
  const labelW = (m: Mark<MapRow>) => labelWidth(...labelText(m), isOpen(m) ? 17 : 13, size?.font);
  /** Water colour at a pixel: the depth step of (top traders' net − everyone else's net) there. */
  const tintAt = (x: number, y: number) => TINT[depth((1 - y / H - x / W) * (hi - lo))!];
  const slope = -Math.atan(H / W);
  const start = lo + (64 / W) * (hi - lo); // clear of the left edge's tick labels
  const contourAt = (g: number, from = start) => ({ x: fx(from) * W, y: (1 - fx(from + g)) * H });
  const along = (g: number, len: number, from = start, lift = 8): Box[] => [0.15, 0.5, 0.85].map((f) => { // text set on a slope, covered by three boxes
    const { x, y } = contourAt(g, from), cx = x + Math.cos(slope) * len * f, cy = y + Math.sin(slope) * len * f - lift;
    return { l: cx - len / 6, r: cx + len / 6, t: cy - 12, b: cy + 12 };
  });
  // "They agree" sits on the strip at the first stretch with no asset under it
  const agreeFrom = [0, 0.1, 0.2, 0.3, 0.4, 0.5].map((f) => start + f * (hi - lo))
    .find((from) => !along(0, 72, from, 0).some((b) => marks.some((m) => { const x = fx(m.x) * W, y = (1 - fx(m.y)) * H; return x > b.l - 8 && x < b.r + 8 && y > b.t && y < b.b; })));
  const reserved: Box[] = [
    ...(agreeFrom == null ? [] : along(0, 72, agreeFrom, 0)),
    { l: 0, t: 0, r: CORNER_W, b: 36 }, { l: 0, t: 0, r: 60, b: 230 }, { l: W - AXIS_W, t: H - 76, r: W, b: H }, { l: 0, t: H - 24, r: W, b: H },
    ...along(GAP_CLOSE, 20), ...along(GAP_OPEN, 130),
  ];
  const place = (explaining: boolean) => placeLabels(marks.map((m) => {
    const big = isOpen(m), long = explaining && explained(m);
    const w = long ? Math.max(labelW(m), ...explanation(m).map((t) => labelWidth("", t, 13, size?.font))) : labelW(m);
    return { key: m.key, px: fx(m.x) * W, py: (1 - fx(m.y)) * H, w, h: (big ? 24 : 18) + (long ? EXPLAIN_H : 0), r: big ? HIT : DOT + 2 };
  }), W, H, reserved);
  let placed = place(true);
  const explains = marks.some((m) => explained(m) && placed.get(m.key));
  if (!explains) placed = place(false); // no room for the sentence: keep the name

  const span = hi - lo;
  const band = (g: number) => `${0},${span - g} ${span},${-g} ${span},${g} ${0},${span + g}`; // |y − x| ≤ g, y down
  const ticks = [-100, -50, 0, 50, 100].filter((t) => t > lo + 6 && t < hi - 6);
  const segments = Array.from({ length: 12 }, (_, i) => -120 + i * 20); // every other ten points is inked
  const leave = () => { setCard(null); onActive?.(null); };

  return (
    <div ref={ref} className={`relative isolate overflow-hidden bg-deep [container-type:size] ${className}`}>
      <svg viewBox={`0 0 ${span} ${span}`} preserveAspectRatio="none" className="absolute inset-0 -z-10 size-full" aria-hidden>
        <polygon points={band(GAP_OPEN)} className="fill-shelf" />
        <polygon points={band(GAP_CLOSE)} className="fill-shoal" />
        <polygon points={band(AGREE)} className="fill-sand" />
        {[GAP_OPEN, GAP_CLOSE].flatMap((g) => [g, -g].map((s) => (
          <line key={s} x1={0} x2={span} y1={span - s} y2={-s} stroke="var(--color-contour)" strokeWidth={g === GAP_OPEN ? 1.75 : 0.75} vectorEffect="non-scaling-stroke" />
        )))}
      </svg>

      {/* Contour values, set along their lines on the empty upper side */}
      {[GAP_CLOSE, GAP_OPEN].map((g) => (
        <span key={g} aria-hidden className="absolute text-micro font-semibold" style={{ left: contourAt(g).x, top: contourAt(g).y, transform: `rotate(${slope}rad) translateY(-105%)`, transformOrigin: "0 0" }}>
          {g}{g === GAP_OPEN && " points: signals open"}
        </span>
      ))}
      {agreeFrom != null && (
        <span className="pointer-events-none absolute whitespace-nowrap text-micro font-semibold" style={{ left: contourAt(0, agreeFrom).x, top: contourAt(0, agreeFrom).y, transform: `rotate(${slope}rad) translateY(-50%)`, transformOrigin: "0 0" }}>They agree</span>
      )}
      <p className="pointer-events-none absolute left-4 top-3.5 flex items-center gap-2 text-sm font-semibold"><SideMark dir="long" className={MAP_MARK} />Top traders more long</p>
      <p className="pointer-events-none absolute bottom-14 right-4 flex items-center gap-2 text-sm font-semibold"><SideMark dir="short" className={MAP_MARK} />Top traders more short</p>
      <p className="pointer-events-none absolute bottom-8 right-4 flex items-center gap-1 text-micro font-medium">Everyone else&apos;s net position<ArrowRight aria-hidden className="size-3.5" /></p>
      <p className="pointer-events-none absolute left-10 top-14 flex rotate-180 items-center gap-1 text-micro font-medium [writing-mode:vertical-rl]">Top traders&apos; net position<ArrowDown aria-hidden className="size-3.5" /></p>

      {/* Graduated edges: one segment per 10 points of net position */}
      <div aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-paper">
        {segments.map((t) => <span key={t} className="absolute inset-x-0 bg-ink" style={{ bottom: `${fx(t) * 100}%`, height: `${1000 / span}%` }} />)}
        {ticks.map((t) => <span key={t} className="absolute left-3 translate-y-1/2 text-micro font-medium" style={{ bottom: `${fx(t) * 100}%`, textShadow: knockout(tintAt(24, (1 - fx(t)) * H)) }}>{t === 0 ? "even" : signed(t)}</span>)}
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1.5 bg-paper">
        {segments.map((t) => <span key={t} className="absolute inset-y-0 bg-ink" style={{ left: `${fx(t) * 100}%`, width: `${1000 / span}%` }} />)}
        {ticks.map((t) => <span key={t} className="absolute bottom-2.5 -translate-x-1/2 text-micro font-medium" style={{ left: `${fx(t) * 100}%` }}>{t === 0 ? "even" : signed(t)}</span>)}
      </div>

      {marks.map((m) => {
        const big = isOpen(m), at = placed.get(m.key), [name, gap] = labelText(m);
        const on = card === m.key || m.rows.some((r) => r.assetId === active);
        const quiet = (active != null || card != null) && !on;
        const px = fx(m.x) * W, py = (1 - fx(m.y)) * H;
        const enter = () => { setCard(m.key); onActive?.(m.rows[0].assetId); };
        const hit = "absolute -left-3.5 -top-3.5 grid size-7 place-items-center rounded-full";
        const dot = big
          ? <span className="grid size-6 place-items-center rounded-full border-[3px] border-signal bg-paper"><span className="size-2 rounded-full bg-ink" /></span>
          : <span className={`size-2.5 rounded-full bg-ink transition-transform ${on ? "scale-150" : ""}`} />;
        return (
          <div key={m.key} onMouseEnter={enter} onMouseLeave={leave} onFocus={enter} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) leave(); }}>
            <div className={`absolute transition-opacity duration-200 ${on ? "z-10" : ""} ${quiet ? "opacity-30" : ""} ${entrance ? "motion-safe:animate-sink" : ""}`}
              style={{ left: `${fx(m.x) * 100}%`, top: `${(1 - fx(m.y)) * 100}%`, "--sink": ((m.y - m.x) / span) * 100, animationPlayState: entrance === "armed" ? "paused" : undefined } as CSSProperties}>
              {at?.leader && <svg className="absolute size-px overflow-visible" aria-hidden><line x2={at.leader.x} y2={at.leader.y} stroke="var(--color-ink)" strokeWidth={0.75} /></svg>}
              {m.rows.length === 1
                ? <Link href={assetPath(m.rows[0].slug)} aria-label={`${m.rows[0].symbol}, gap ${signed(m.rows[0].gap)}${big ? ", signal open" : ""}${explained(m) ? `. ${explanation(m).join(" ")}` : ""}`} onClick={leave} className={hit}>{dot}</Link>
                : <button type="button" aria-expanded={card === m.key} aria-label={`${m.rows.map((r) => r.symbol).join(", ")}, gap ${signed(m.rows[0].gap)}`} onClick={enter} className={hit}>{dot}</button>}
              {at && (
                <span aria-hidden className={`pointer-events-none absolute whitespace-nowrap leading-none ${size ? "" : "max-lg:hidden"} ${big ? "text-[17px]" : "text-[13px]"}`} style={{ left: at.dx, top: at.dy, paddingBlock: big ? 4 : 3, textShadow: knockout(tintAt(px + at.dx + labelW(m) / 2, py + at.dy + (big ? 12 : 9))) }}>
                  <b className="font-bold">{name}</b> {gap}
                  {explains && explained(m) && <span className="mt-1.5 block text-[13px] leading-[14px]">{explanation(m).map((t) => <span key={t} className="block">{t}</span>)}</span>}
                </span>
              )}
            </div>
            {card === m.key && (
              <Readout m={m} style={{ width: CARD_W, left: Math.max(8, Math.min(W - CARD_W - 8, px - CARD_W / 2)), ...(py > H / 2 ? { bottom: H - py + 12 } : { top: py + 12 }) }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Readout({ m, style }: { m: Mark<MapRow>; style: CSSProperties }) {
  const r = m.rows[0];
  return (
    <div className="absolute z-20 rounded-lg bg-paper p-3.5 text-sm shadow-float" style={style}>
      {m.rows.length === 1 ? (
        <>
          <p className="flex items-center gap-2 font-semibold"><SideMark dir={r.dir} />{r.symbol}<span className="ml-auto">{signed(r.gap)} points</span></p>
          <dl className="mt-2 grid grid-cols-[1fr_auto_auto] gap-x-3 gap-y-1">
            <dt className="text-muted">Top traders</dt><dd className="text-right">{r.smartLongs} long, {r.smartShorts} short</dd><dd className="text-right font-medium">{pct(r.smartNet)}</dd>
            <dt className="text-muted">Everyone else</dt><dd className="text-right">{r.restLongs} long, {r.restShorts} short</dd><dd className="text-right font-medium">{pct(r.restNet)}</dd>
          </dl>
          {r.openEvent && <p className="mt-2 font-semibold text-signal">Signal open</p>}
        </>
      ) : (
        <>
          <p className="text-muted">{m.rows.length} assets, top traders {pct(m.y)}, everyone else {pct(m.x)}</p>
          <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1.5">{m.rows.map((x) => <Link key={x.assetId} href={assetPath(x.slug)} className="link font-semibold">{x.symbol}</Link>)}</p>
        </>
      )}
    </div>
  );
}
