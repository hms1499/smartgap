import type { AssetPage } from "@/lib/asset.ts";
import { CLOSE_REASON, utc } from "@/lib/format.ts";
import { GAP_OPEN } from "@/lib/rules.ts";
import { Lean, Return } from "../ui/Value.tsx";

export function AssetSignals({ events }: { events: AssetPage["events"] }) {
  if (events.length === 0) return <p className="text-muted">No signal has opened yet. One opens when the gap passes {GAP_OPEN} points for two snapshots in a row.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead><tr>
          <th scope="col">Opened</th><th scope="col">Top traders</th>
          <th scope="col" className="num hidden md:table-cell">Gap at open</th><th scope="col" className="num hidden md:table-cell">Peak</th>
          <th scope="col" className="hidden sm:table-cell">Status</th>
          <th scope="col" className="num">1 day</th><th scope="col" className="num">7 days</th>
        </tr></thead>
        <tbody>{events.map((e) => (
          <tr key={e.id}>
            <td className="sm:whitespace-nowrap">{utc(e.openedAt)}</td>
            <td><Lean dir={e.direction} /> <span className="text-muted max-sm:block max-sm:text-micro">{e.confidence}</span></td>
            <td className="num hidden md:table-cell">{Math.round(e.openGap)}</td>
            <td className="num hidden md:table-cell">{Math.round(e.peakGap)}</td>
            <td className="hidden sm:table-cell">{e.closedAt ? `closed ${utc(e.closedAt)}, ${CLOSE_REASON[e.closeReason ?? ""] ?? e.closeReason}` : "open"}</td>
            <td className="num"><Return value={e.ret1d} due={e.ret1dDue} /></td>
            <td className="num"><Return value={e.ret7d} due={e.ret7dDue} /></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
