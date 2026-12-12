import type { Dir } from "@/lib/rules.ts";
import { pct, tone } from "@/lib/format.ts";

/** "long" or "short" in its side colour. */
export function Side({ dir }: { dir: Dir | null }) {
  return <span className={`font-medium ${tone(dir)}`}>{dir ?? "none"}</span>;
}

/** A signed return coloured by sign; a missing one says why. */
export function Return({ value, due, digits = 2 }: { value: number | null; due?: boolean; digits?: number }) {
  if (value == null) return <span className="text-muted">{due ? "no price" : "pending"}</span>;
  return <span className={tone(value)}>{pct(value, digits)}</span>;
}
