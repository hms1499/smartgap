import { ChevronDown, ChevronUp } from "lucide-react";
import Link from "next/link";
import type { BoardRow } from "@/lib/board.ts";
import type { Sort, SortKey } from "@/lib/boardView.ts";
import { ASSET_CLASS, pct, perpLean, signed } from "@/lib/format.ts";
import { holders } from "@/lib/boardView.ts";
import { AGREE } from "@/lib/map.ts";
import { gapWords } from "@/lib/signal.ts";
import { assetPath } from "@/lib/site.ts";
import { Sparkline } from "../charts/Sparkline.tsx";
import { GapScale } from "../map/GapScale.tsx";
import { SideMark } from "../ui/Value.tsx";

function Funding({ r }: { r: BoardRow }) {
  if (r.fundingApr == null) return <span className="text-muted">{r.hlCoin ? "n/a" : "not listed"}</span>;
  return (
    <>
      <span className={r.marketClosed ? "text-muted" : "font-medium"}>{pct(r.fundingApr)}</span>
      <Sub>{r.marketClosed ? "market closed" : perpLean(r.fundingSide)}</Sub>
    </>
  );
}

const Sub = ({ children }: { children: string }) => <span className="block text-micro text-muted">{children}</span>;

const Heads = ({ longs, shorts }: { longs: number; shorts: number }) => (
  <span className="whitespace-nowrap">{longs} long <span className="text-muted">/ {shorts} short</span></span>
);

export function BoardTable({ rows, sort, onSort, active, onActive }: {
  rows: BoardRow[]; sort: Sort; onSort: (s: Sort) => void; active: number | null; onActive: (id: number | null) => void;
}) {
  const head = (key: SortKey, label: string, className = "", right = false) => {
    const on = sort.key === key, Arrow = on && !sort.desc ? ChevronUp : ChevronDown;
    return (
      <th scope="col" aria-sort={on ? (sort.desc ? "descending" : "ascending") : undefined} className={`${right ? "num" : ""} ${className}`}>
        <button type="button" onClick={() => onSort({ key, desc: on ? !sort.desc : key !== "symbol" })}
          className={`group inline-flex items-center gap-1 py-1 transition-colors hover:text-ink ${right ? "flex-row-reverse" : ""} ${on ? "font-semibold text-ink" : ""}`}>
          {label}<Arrow aria-hidden className={`size-3.5 ${on ? "" : "opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60"}`} />
        </button>
      </th>
    );
  };
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="data-table">
        <caption className="sr-only">Assets by gap between top traders and everyone else</caption>
        <thead>
          <tr>
            {head("symbol", "Asset", "!pl-2")}
            <th scope="col"><span className="inline-block py-1">Net position</span></th>
            {head("gap", "Gap", "", true)}
            {head("smart", "Top traders", "hidden sm:table-cell")}
            {head("rest", "Everyone else", "hidden xl:table-cell")}
            {head("confidence", "Confidence", "hidden 2xl:table-cell")}
            {head("funding", "Funding a year", "hidden md:table-cell", true)}
            <th scope="col" className="hidden !pr-2 xl:table-cell"><span className="inline-block py-1">Gap, 24h</span></th>
          </tr>
        </thead>
        <tbody onMouseLeave={() => onActive(null)}>
          {rows.map((r) => (
            <tr key={r.assetId} onMouseEnter={() => onActive(r.assetId)} onFocus={() => onActive(r.assetId)} onBlur={() => onActive(null)} className={active === r.assetId ? "bg-shoal/60" : ""}>
              <th scope="row" className="!pl-2">
                <Link href={assetPath(r.slug)} className="link font-semibold">{r.symbol}</Link>
                <span className="block max-w-40 truncate text-micro text-muted"><span className="max-sm:hidden">{ASSET_CLASS[r.assetClass] ?? r.assetClass}, </span>{r.confidence === "low" ? "thin sample" : `${holders(r)} traders`}</span>
              </th>
              <td className="w-[30%] min-w-32 sm:min-w-40"><GapScale smart={r.smartNet} rest={r.restNet} /></td>
              <td className="num">
                <span className="inline-flex items-center gap-1.5 text-base font-semibold"><SideMark dir={r.dir} />{signed(r.gap)}</span>
                {r.gap != null && (
                  <span className="block text-micro text-muted">
                    {Math.abs(r.gap) < AGREE ? "they agree" : <><span className="max-xl:hidden">top traders </span>{gapWords(r.gap, r.restNet)}</>}
                  </span>
                )}
                {r.openEvent && <span className="block text-micro font-semibold text-signal">signal open</span>}
              </td>
              <td className="hidden sm:table-cell"><Heads longs={r.smartLongs} shorts={r.smartShorts} /></td>
              <td className="hidden xl:table-cell"><Heads longs={r.restLongs} shorts={r.restShorts} /></td>
              <td className="hidden 2xl:table-cell">{r.confidence}</td>
              <td className="num hidden md:table-cell"><Funding r={r} /></td>
              <td className="hidden !pr-2 xl:table-cell"><Sparkline points={r.spark} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
