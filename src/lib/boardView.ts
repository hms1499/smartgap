// Filtering and sorting for the board table and map. Pure functions only.
import type { BoardRow } from "./board.ts";

export type ClassFilter = "all" | "crypto" | "equities" | "commodities";
export type Filters = { cls: ClassFilter; hlOnly: boolean; thin: boolean };
export type SortKey = "symbol" | "gap" | "smart" | "rest" | "confidence" | "funding";
export type Sort = { key: SortKey; desc: boolean };

export const DEFAULT_FILTERS: Filters = { cls: "all", hlOnly: false, thin: false };
export const DEFAULT_SORT: Sort = { key: "gap", desc: true };

type Filterable = Pick<BoardRow, "assetClass" | "hlCoin" | "confidence">;

export const filterRows = <T extends Filterable>(rows: T[], f: Filters): T[] =>
  rows.filter((r) => (f.cls === "all" || r.assetClass === f.cls) && (!f.hlOnly || r.hlCoin != null) && (f.thin || r.confidence !== "low"));

type Sortable = Pick<BoardRow, "symbol" | "gap" | "smartLongs" | "smartShorts" | "restLongs" | "restShorts" | "confidence" | "fundingApr">;
const RANK = { low: 0, medium: 1, high: 2 };

const VALUE: Record<SortKey, (r: Sortable) => string | number | null> = {
  symbol: (r) => r.symbol,
  gap: (r) => (r.gap == null ? null : Math.abs(r.gap)),
  smart: (r) => r.smartLongs + r.smartShorts,
  rest: (r) => r.restLongs + r.restShorts,
  confidence: (r) => RANK[r.confidence],
  funding: (r) => r.fundingApr,
};

export const holders = (r: Pick<BoardRow, "smartLongs" | "smartShorts" | "restLongs" | "restShorts">) => r.smartLongs + r.smartShorts + r.restLongs + r.restShorts;

type Signal = Parameters<typeof holders>[0] & Pick<BoardRow, "openEvent" | "smartNet" | "restNet">;

/** The open signal to lead with: most holders, so a wide gap among six people never makes the headline over a better sample. */
export const mostHeldSignal = <T extends Signal>(rows: T[]) =>
  rows.filter((r): r is T & { smartNet: number; restNet: number } => r.openEvent && r.smartNet != null && r.restNet != null).sort((a, b) => holders(b) - holders(a))[0];

/** Stable sort. Missing values go last in either direction. */
export function sortRows<T extends Sortable>(rows: T[], { key, desc }: Sort): T[] {
  const value = VALUE[key];
  return [...rows].sort((a, b) => {
    const x = value(a), y = value(b);
    if (x == null || y == null) return x === y ? 0 : x == null ? 1 : -1;
    const c = typeof x === "string" ? x.localeCompare(y as string) : x - (y as number);
    return desc ? -c : c;
  });
}
