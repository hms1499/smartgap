import { pct } from "@/lib/format.ts";
import { depth, type Depth } from "@/lib/map.ts";

// Net positioning on a −100..+100 axis. Filled dot = top traders, ring = everyone else.
// The bar between them takes the depth tint of the gap. Positioned HTML, so the dots stay round at any width.

const FILL: Record<Depth, string> = { land: "bg-sand", shoal: "bg-shoal", shelf: "bg-shelf", deep: "bg-deep" };
const pos = (v: number) => (v + 100) / 2; // percent from the left edge
const label = (smart: number | null, rest: number | null) => `Top traders net ${pct(smart)}, everyone else net ${pct(rest)}`;
type Nets = { smart: number | null; rest: number | null };

const bar = ({ smart, rest }: Nets) => (smart == null || rest == null ? null
  : { className: FILL[depth(smart - rest)!], style: { left: `${pos(Math.min(smart, rest))}%`, width: `${Math.abs(smart - rest) / 2}%` } });

/** Compact version for table rows. */
export function GapScale({ smart, rest }: Nets) {
  const b = bar({ smart, rest });
  return (
    <div role="img" aria-label={label(smart, rest)} className="relative mx-1.5 h-4">
      <div className="absolute inset-x-0 top-1/2 h-px bg-rule" />
      <div className="absolute inset-y-0.5 left-1/2 w-px bg-muted/60" />
      {b && <div className={`absolute inset-y-0.5 ${b.className}`} style={b.style} />}
      {rest != null && <div className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-paper" style={{ left: `${pos(rest)}%` }} />}
      {smart != null && <div className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink" style={{ left: `${pos(smart)}%` }} />}
    </div>
  );
}

/** Full-size version: both groups named at their position, the distance written on the bar. */
export function GapScaleLarge({ smart, rest }: Nets) {
  const b = bar({ smart, rest });
  // Shifting a label by its own share of the axis keeps it inside the frame at both ends.
  const tag = (v: number) => ({ left: `${pos(v)}%`, transform: `translateX(-${pos(v)}%)` });
  return (
    <div role="img" aria-label={label(smart, rest)} className="text-sm">
      <div className="relative h-7">{smart != null && <p className="absolute whitespace-nowrap" style={tag(smart)}><b className="font-semibold">Top traders</b> {pct(smart)}</p>}</div>
      <div className="relative mx-2 h-10">
        <div className="absolute inset-0 rounded-sm bg-paper ring-1 ring-inset ring-rule" />
        {b && <div className={`absolute inset-y-0 ${b.className}`} style={b.style} />}
        {[25, 50, 75].map((x) => <div key={x} className={`absolute bottom-0 w-px bg-ink/50 ${x === 50 ? "h-full" : "h-2"}`} style={{ left: `${x}%` }} />)}
        {rest != null && <div className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-paper" style={{ left: `${pos(rest)}%` }} />}
        {smart != null && <div className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink" style={{ left: `${pos(smart)}%` }} />}
      </div>
      <div className="relative mt-1.5 h-6">{rest != null && <p className="absolute whitespace-nowrap" style={tag(rest)}><b className="font-semibold">Everyone else</b> {pct(rest)}</p>}</div>
      <div className="mt-1 flex justify-between text-micro text-muted"><span>All short</span><span>Even</span><span>All long</span></div>
    </div>
  );
}
