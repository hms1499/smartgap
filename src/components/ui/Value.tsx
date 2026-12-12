import type { Dir } from "@/lib/rules.ts";
import { pct, tone } from "@/lib/format.ts";

/** Buoy shapes, so a side reads without colour: a green cone for long, a red can for short. */
export function SideMark({ dir, className = "size-2.5" }: { dir: Dir | null; className?: string }) {
  if (!dir) return null;
  return (
    <svg viewBox="0 0 10 10" className={`shrink-0 ${className}`} aria-hidden>
      {dir === "long" ? <path d="M5 0 10 10H0z" className="fill-long" /> : <rect x="1" width="8" height="10" className="fill-short" />}
    </svg>
  );
}

/** "long" or "short" with its mark. */
export function Side({ dir }: { dir: Dir | null }) {
  return <span className={`inline-flex items-center gap-1.5 font-medium ${tone(dir)}`}><SideMark dir={dir} />{dir ?? "none"}</span>;
}

/** A signal's direction: where top traders stand relative to everyone else, not a side to take. */
export function Lean({ dir }: { dir: Dir }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap font-medium ${tone(dir)}`}><SideMark dir={dir} />more {dir}</span>;
}

/** A signed return coloured by sign; a missing one says why. */
export function Return({ value, due, digits = 2 }: { value: number | null; due?: boolean; digits?: number }) {
  if (value == null) return <span className="text-muted">{due ? "not scored" : "pending"}</span>;
  return <span className={`font-medium ${tone(value)}`}>{pct(value, digits)}</span>;
}
