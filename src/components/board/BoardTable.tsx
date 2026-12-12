import Link from "next/link";
import type { BoardRow } from "@/lib/board.ts";
import { ASSET_CLASS, pct, signed, tone } from "@/lib/format.ts";
import { assetPath } from "@/lib/site.ts";
import { Dumbbell } from "../charts/Dumbbell.tsx";
import { Sparkline } from "../charts/Sparkline.tsx";

function Funding({ r }: { r: BoardRow }) {
  if (r.fundingApr == null) return <span className="text-muted">not listed</span>;
  if (r.marketClosed) return <span className="text-muted">{pct(r.fundingApr)} a year<span className="block text-micro">market closed</span></span>;
  return (
    <span>
      <span className={tone(r.fundingApr)}>{pct(r.fundingApr)}</span> a year
      {r.contrarian && <span className="block text-micro font-medium">signal runs against it</span>}
    </span>
  );
}

function Row({ r }: { r: BoardRow }) {
  const bar = r.dir === "long" ? "before:bg-long" : "before:bg-short";
  return (
    <tr>
      <th scope="row" className={`relative !pl-3 ${r.openEvent ? `before:absolute before:inset-y-2 before:left-0 before:w-0.5 ${bar}` : ""}`}>
        <Link href={assetPath(r.slug)} className="link font-semibold">{r.symbol}</Link>
        <span className="block text-micro text-muted">{ASSET_CLASS[r.assetClass] ?? r.assetClass}</span>
      </th>
      <td className="w-[32%] min-w-40"><Dumbbell smart={r.smartNet} rest={r.restNet} dir={r.dir} /></td>
      <td className={`num font-semibold ${tone(r.gap)}`}>
        {signed(r.gap)}
        {r.openEvent && <span className="block text-micro font-normal">signal open</span>}
      </td>
      <td className="hidden whitespace-nowrap md:table-cell">
        <span className="block">top {r.smartLongs} long, {r.smartShorts} short</span>
        <span className="block text-muted">rest {r.restLongs} long, {r.restShorts} short</span>
      </td>
      <td className={`hidden lg:table-cell ${r.confidence === "high" ? "font-medium" : "text-muted"}`}>{r.confidence}</td>
      <td className="hidden sm:table-cell"><Funding r={r} /></td>
      <td className="hidden md:table-cell"><Sparkline values={r.spark} /></td>
    </tr>
  );
}

export function BoardTable({ rows, caption }: { rows: BoardRow[]; caption: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="!pl-3">Asset</th>
            <th scope="col">Net position, short to long</th>
            <th scope="col" className="num">Gap</th>
            <th scope="col" className="hidden md:table-cell">Traders holding</th>
            <th scope="col" className="hidden lg:table-cell">Confidence</th>
            <th scope="col" className="hidden sm:table-cell">Hyperliquid funding</th>
            <th scope="col" className="hidden whitespace-nowrap md:table-cell">Gap, 24h</th>
          </tr>
        </thead>
        <tbody>{rows.map((r) => <Row key={r.assetId} r={r} />)}</tbody>
      </table>
    </div>
  );
}
