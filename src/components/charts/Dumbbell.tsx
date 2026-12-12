import type { CSSProperties } from "react";
import type { Dir } from "@/lib/rules.ts";
import { pct } from "@/lib/format.ts";

// Net positioning on a −100..+100 axis. Filled dot = top traders, ring = everyone else.
// Positioned HTML rather than SVG so the dots stay round at any width.

const pos = (v: number) => (v + 100) / 2; // percent from the left edge
const bar = (dir: Dir | null) => (dir === "long" ? "bg-long" : dir === "short" ? "bg-short" : "bg-muted");
const label = (smart: number | null, rest: number | null) => `Top traders net ${pct(smart)}, everyone else net ${pct(rest)}`;

/** Compact row version for tables. */
export function Dumbbell({ smart, rest, dir }: { smart: number | null; rest: number | null; dir: Dir | null }) {
  return (
    <div role="img" aria-label={label(smart, rest)} className="relative mx-1.5 h-4">
      <div className="absolute inset-x-0 top-1/2 h-px bg-rule" />
      {[25, 75].map((x) => <div key={x} className="absolute top-1/2 h-1.5 w-px -translate-y-1/2 bg-rule" style={{ left: `${x}%` }} />)}
      <div className="absolute left-1/2 top-1/2 h-2.5 w-px -translate-y-1/2 bg-muted" />
      {smart != null && rest != null && (
        <div className={`absolute top-1/2 h-0.5 -translate-y-1/2 ${bar(dir)}`}
          style={{ left: `${pos(Math.min(smart, rest))}%`, width: `${Math.abs(smart - rest) / 2}%` }} />
      )}
      {rest != null && <div className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-ink bg-fog" style={{ left: `${pos(rest)}%` }} />}
      {smart != null && <div className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink" style={{ left: `${pos(smart)}%` }} />}
    </div>
  );
}

const TICKS = [-100, -75, -50, -25, 0, 25, 50, 75, 100];

/**
 * The hero ruler: a graduated short-to-long scale with the gap measured like a caliper.
 * On load both dots open out from the midpoint of the gap (skipped under reduced motion).
 */
export function GapRuler({ smart, rest, gap, dir }: { smart: number | null; rest: number | null; gap: number | null; dir: Dir | null }) {
  const span = smart != null && rest != null ? { lo: pos(Math.min(smart, rest)), hi: pos(Math.max(smart, rest)) } : null;
  const mid = span ? (span.lo + span.hi) / 2 : 50;
  const from = { "--from": `${mid}%` } as CSSProperties;

  return (
    <figure className="max-w-4xl">
      <div role="img" aria-label={label(smart, rest)} className="relative mx-2 h-24">
        {/* caliper bracket and the gap in points */}
        {span && gap != null && Math.abs(gap) >= 1 && (
          <>
            <div className="absolute top-7 h-3 border-x border-t border-ink motion-safe:animate-caliper-span" style={{ left: `${span.lo}%`, width: `${span.hi - span.lo}%` }} />
            <p className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-sm font-semibold" style={{ left: `${Math.min(Math.max(mid, 10), 90)}%` }}>
              {Math.round(Math.abs(gap))} points apart
            </p>
          </>
        )}
        {/* scale */}
        <div className="absolute inset-x-0 top-15 h-px bg-rule" />
        {TICKS.map((t) => (
          <div key={t} className={`absolute top-15 w-px -translate-y-1/2 ${t % 100 === 0 ? "h-4 bg-muted" : t % 50 === 0 ? "h-3 bg-rule" : "h-2 bg-rule"}`} style={{ left: `${pos(t)}%` }} />
        ))}
        {span && (
          <div className={`absolute top-15 h-1 -translate-y-1/2 motion-safe:animate-caliper-span ${bar(dir)}`} style={{ left: `${span.lo}%`, width: `${span.hi - span.lo}%` }} />
        )}
        {rest != null && <div className="absolute top-15 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-fog motion-safe:animate-caliper" style={{ left: `${pos(rest)}%`, ...from }} />}
        {smart != null && <div className="absolute top-15 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink motion-safe:animate-caliper" style={{ left: `${pos(smart)}%`, ...from }} />}
        <div className="absolute inset-x-0 top-19 flex justify-between text-micro text-muted">
          <span className="-translate-x-2">All short</span><span>Even</span><span className="translate-x-2">All long</span>
        </div>
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-ink" />Top traders, net {pct(smart)}</span>
        <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full border-[1.5px] border-ink" />Everyone else, net {pct(rest)}</span>
      </figcaption>
    </figure>
  );
}

/** Inline key for the two dots, for use in running text. */
export function DotKey({ kind }: { kind: "top" | "rest" }) {
  return <span aria-hidden className={`inline-block size-2.5 rounded-full align-[-1px] ${kind === "top" ? "bg-ink" : "border-[1.5px] border-ink"}`} />;
}
