import Link from "next/link";
import type { TrackEvent } from "@/lib/track.ts";
import { CLOSE_REASON, utc } from "@/lib/format.ts";
import { assetPath } from "@/lib/site.ts";
import { Lean, Return } from "../ui/Value.tsx";

/** Every signal ever opened, newest first. */
export function SignalLog({ events }: { events: TrackEvent[] }) {
  if (events.length === 0) return <p className="text-muted">No signal has opened yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead><tr>
          <th scope="col">Asset</th><th scope="col">Top traders</th><th scope="col">Opened</th>
          <th scope="col" className="num hidden md:table-cell">Gap at open</th>
          <th scope="col" className="num hidden md:table-cell">Peak</th>
          <th scope="col" className="hidden md:table-cell">Confidence</th>
          <th scope="col" className="hidden lg:table-cell">Status</th>
          <th scope="col" className="num">1 day</th><th scope="col" className="num max-sm:hidden">7 days</th>
        </tr></thead>
        <tbody>{events.map((e) => (
          <tr key={e.id}>
            <th scope="row"><Link href={assetPath(e.slug)} className="link font-semibold">{e.symbol}</Link></th>
            <td><Lean dir={e.direction} /></td>
            <td className="sm:whitespace-nowrap">{utc(e.openedAt)}{e.atLaunch && <span className="block text-micro text-muted"><span className="max-sm:hidden">already open, </span>not counted</span>}</td>
            <td className="num hidden md:table-cell">{Math.round(e.openGap)}</td>
            <td className="num hidden md:table-cell">{Math.round(e.peakGap)}</td>
            <td className="hidden md:table-cell">{e.confidence}{e.posted && <span className="text-muted">, posted</span>}</td>
            <td className="hidden lg:table-cell">{e.closedAt ? `closed, ${CLOSE_REASON[e.closeReason ?? ""] ?? e.closeReason}` : "open"}</td>
            <td className="num"><Return value={e.ret1d} due={e.ret1dDue} /></td>
            <td className="num max-sm:hidden"><Return value={e.ret7d} due={e.ret7dDue} /></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
