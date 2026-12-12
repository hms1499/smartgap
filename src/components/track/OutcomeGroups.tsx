import type { TrackEvent } from "@/lib/track.ts";
import { summarize } from "@/lib/outcomes.ts";
import { pct, tone } from "@/lib/format.ts";

const GROUPS: [string, (e: TrackEvent) => boolean][] = [
  ["All signals", () => true],
  ["High confidence", (e) => e.confidence === "high"],
  ["Medium confidence", (e) => e.confidence === "medium"],
  ["Posted to Telegram at open", (e) => e.posted],
  ["Against the perp market", (e) => e.contrarian === true],
  ["With the perp market", (e) => e.contrarian === false],
];

function Cells({ s }: { s: ReturnType<typeof summarize> }) {
  if (s.n === 0) return <><td className="num text-muted">0</td><td className="num text-muted">n/a</td><td className="num text-muted">n/a</td></>;
  return (
    <>
      <td className="num">{s.n}</td>
      <td className="num">{Math.round(s.hitRate! * 100)}%</td>
      <td className={`num font-medium ${tone(s.median)}`}>{pct(s.median, 2)}</td>
    </>
  );
}

/** Hit rate and median return per group, at both horizons. */
export function OutcomeGroups({ events }: { events: TrackEvent[] }) {
  if (events.every((e) => e.ret1d == null && e.ret7d == null)) {
    return (
      <table className="data-table max-w-md">
        <caption className="sr-only">Signals by group</caption>
        <thead><tr><th scope="col">Group</th><th scope="col" className="num">Signals</th></tr></thead>
        <tbody>{GROUPS.map(([name, keep]) => <tr key={name}><th scope="row">{name}</th><td className="num">{events.filter(keep).length}</td></tr>)}</tbody>
      </table>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <caption className="sr-only">Hit rate and median return by group</caption>
        <thead>
          <tr>
            <th scope="col" rowSpan={2}>Group</th>
            <th scope="col" rowSpan={2} className="num">Signals</th>
            <th scope="colgroup" colSpan={3} className="num">After 1 day</th>
            <th scope="colgroup" colSpan={3} className="num">After 7 days</th>
          </tr>
          <tr>{["Scored", "Right", "Median", "Scored", "Right", "Median"].map((h, i) => <th key={i} scope="col" className="num">{h}</th>)}</tr>
        </thead>
        <tbody>
          {GROUPS.map(([name, keep]) => {
            const es = events.filter(keep);
            return (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td className="num">{es.length}</td>
                <Cells s={summarize(es.map((e) => e.ret1d))} />
                <Cells s={summarize(es.map((e) => e.ret7d))} />
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
