"use client";
import { useState } from "react";
import type { BoardRow } from "@/lib/board.ts";
import { DEFAULT_FILTERS, DEFAULT_SORT, filterRows, sortRows, type ClassFilter, type Filters } from "@/lib/boardView.ts";
import { DepthMap } from "../map/DepthMap.tsx";
import { buttonClass } from "../ui/ButtonLink.tsx";
import { BoardTable } from "./BoardTable.tsx";

const CLASSES: [ClassFilter, string][] = [["all", "All"], ["crypto", "Crypto"], ["equities", "Stocks"], ["commodities", "Commodities"]];

/** The map and the table over one set of filters. Pointing at an asset in either isolates it in both. */
export function BoardWorkspace({ rows }: { rows: BoardRow[] }) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [active, setActive] = useState<number | null>(null);

  const comparable = rows.filter((r) => r.confidence !== "low");
  const shown = sortRows(filterRows(rows, filters), sort);
  const count = (cls: ClassFilter) => filterRows(rows, { ...filters, cls }).length;
  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  return (
    <>
      <a href="#assets" className="sr-only focus:not-sr-only focus:mb-2 focus:inline-block focus:font-semibold focus:underline">Skip the map, go to the table</a>
      <figure>
        <DepthMap rows={shown.filter((r) => r.confidence !== "low")} domainRows={comparable} active={active} onActive={setActive} className="h-[25rem] rounded-lg md:h-[27rem]" />
        <figcaption className="mt-2 text-sm text-muted">
          Right: everyone else is more long. Up: top traders are more long. On the sand strip they agree; the further from it, the bigger the gap.
        </figcaption>
      </figure>

      <section aria-labelledby="assets" className="mt-10">
        <h2 id="assets" className="scroll-mt-4 text-heading">Asset by asset</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
          Each row compares top traders{" "}
          <span className="whitespace-nowrap">(<span aria-hidden className="inline-block size-2.5 rounded-full bg-ink" /> filled dot)</span> with everyone else{" "}
          <span className="whitespace-nowrap">(<span aria-hidden className="inline-block size-2.5 rounded-full border-2 border-ink bg-paper" /> ring)</span>. The longer
          the bar, the further apart they stand. A wide gap among a handful of traders means less than a smaller one among many.
        </p>
      </section>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
        <div role="group" aria-label="Asset class" className="flex max-w-full overflow-x-auto rounded-md border border-ink/25 bg-paper">
          {CLASSES.map(([cls, name]) => (
            <button key={cls} type="button" aria-pressed={filters.cls === cls} onClick={() => set({ cls })}
              className={`h-9 whitespace-nowrap border-l border-rule px-2.5 sm:px-3.5 font-medium transition-colors -outline-offset-2 first:border-l-0 ${filters.cls === cls ? "bg-ink text-paper" : "hover:bg-shoal"}`}>
              {name} <span className={filters.cls === cls ? "text-shelf" : "text-muted"}>{count(cls)}</span>
            </button>
          ))}
        </div>
        <Check checked={filters.hlOnly} onChange={(hlOnly) => set({ hlOnly })}>On Hyperliquid only</Check>
        <Check checked={filters.thin} onChange={(thin) => set({ thin })}>Include assets with fewer than three top traders</Check>
      </div>

      {shown.length
        ? <BoardTable rows={shown} sort={sort} onSort={setSort} active={active} onActive={setActive} />
        : (
          <div className="mt-6 rounded-lg bg-shoal px-5 py-8">
            <p className="font-semibold">No asset matches these filters.</p>
            <button type="button" onClick={() => setFilters(DEFAULT_FILTERS)} className={`mt-4 ${buttonClass("secondary")}`}>Clear filters</button>
          </div>
        )}
    </>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: string }) {
  return (
    <label className="inline-flex min-h-9 cursor-pointer items-center gap-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-ink" />{children}
    </label>
  );
}
