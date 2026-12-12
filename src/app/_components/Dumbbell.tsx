import type { Dir } from "@/lib/rules.ts";

/** Net positioning on a -100..+100 axis: filled dot = top traders, ring = everyone else. HTML so dots stay round at any width. */
export function Dumbbell({ smart, rest, dir, size = "row" }: { smart: number | null; rest: number | null; dir: Dir | null; size?: "row" | "hero" }) {
  const hero = size === "hero";
  const pos = (v: number) => `${(v + 100) / 2}%`;
  const color = dir === "long" ? "bg-long" : dir === "short" ? "bg-short" : "bg-muted";
  const dot = hero ? "size-4" : "size-2.5";
  return (
    <div role="img" aria-label={`Top traders net ${fmt(smart)}, everyone else net ${fmt(rest)}`} className={`relative ${hero ? "h-6 mx-2" : "h-4 mx-1.5"}`}>
      <div className="absolute inset-x-0 top-1/2 h-px bg-rule" />
      <div className={`absolute left-1/2 top-1/2 -translate-y-1/2 w-px bg-muted ${hero ? "h-4" : "h-2.5"}`} />
      {smart != null && rest != null && (
        <div className={`absolute top-1/2 -translate-y-1/2 ${color} ${hero ? "h-1" : "h-0.5"}`}
          style={{ left: pos(Math.min(smart, rest)), width: `${Math.abs(smart - rest) / 2}%` }} />
      )}
      {rest != null && <div className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-ink bg-fog ${dot}`} style={{ left: pos(rest) }} />}
      {smart != null && <div className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ${dot}`} style={{ left: pos(smart) }} />}
    </div>
  );
}

export const fmt = (v: number | null) => (v == null ? "n/a" : `${v > 0 ? "+" : ""}${Math.round(v)}%`);
