import type { Metadata } from "next";
import Link from "next/link";
import { getTrackRecord, type TrackEvent } from "@/lib/track.ts";
import { summarize } from "@/lib/outcomes.ts";
import { Nav } from "../_components/Nav.tsx";
import { Footer } from "../_components/Footer.tsx";

export const metadata: Metadata = { title: "Track record: smartgap" };

const MIN_SAMPLE = 20;
const CLOSE_REASON: Record<string, string> = { gap_closed: "gap narrowed", flipped: "flipped", disappeared: "dropped out" };
const utc = (iso: string) => iso.replace("T", " ").slice(0, 16) + " UTC";
const signed = (v: number | null, digits = 2) => (v == null ? "n/a" : `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`);
const tone = (dir: string) => (dir === "long" ? "text-long" : "text-short");
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

function headline(events: TrackEvent[], startedAt: string | null) {
  const s = summarize(events.map((e) => e.ret1d));
  if (s.n === 0) {
    const first = events.filter((e) => !e.ret1dDue).map((e) => e.openedAt).sort()[0];
    return first
      ? `No signal is a day old yet. The first one-day results arrive on ${day(new Date(Date.parse(first) + 86_400_000).toISOString())}.`
      : `No signal has opened since tracking began${startedAt ? ` on ${day(startedAt)}` : ""}.`;
  }
  return `Signals were right ${s.hits} of ${s.n} times one day after opening.`;
}

function Cell({ s }: { s: ReturnType<typeof summarize> }) {
  if (s.n === 0) return <><td className="py-2 pr-4 text-muted">0</td><td className="py-2 pr-4 text-muted">n/a</td><td className="py-2 pr-6 text-muted">n/a</td></>;
  return (
    <>
      <td className="py-2 pr-4 tabular-nums">{s.n}</td>
      <td className="py-2 pr-4 tabular-nums">{Math.round(s.hitRate! * 100)}%</td>
      <td className={`py-2 pr-6 tabular-nums ${s.median! > 0 ? "text-long" : s.median! < 0 ? "text-short" : ""}`}>{signed(s.median)}</td>
    </>
  );
}

function Groups({ events }: { events: TrackEvent[] }) {
  const groups: [string, TrackEvent[]][] = [
    ["All signals", events],
    ["High confidence", events.filter((e) => e.confidence === "high")],
    ["Medium confidence", events.filter((e) => e.confidence === "medium")],
    ["Posted to Telegram", events.filter((e) => e.posted)],
    ["Against Hyperliquid funding", events.filter((e) => e.contrarian === true)],
    ["With Hyperliquid funding", events.filter((e) => e.contrarian === false)],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Hit rate and median return by group</caption>
        <thead>
          <tr className="text-left text-muted">
            <th scope="col" rowSpan={2} className="pb-2 pr-6 font-normal align-bottom">Group</th>
            <th scope="col" rowSpan={2} className="pb-2 pr-6 font-normal align-bottom">Signals</th>
            <th scope="colgroup" colSpan={3} className="pb-1 pr-6 font-normal">After 1 day</th>
            <th scope="colgroup" colSpan={3} className="pb-1 font-normal">After 7 days</th>
          </tr>
          <tr className="text-left text-muted">
            {["Scored", "Right", "Median", "Scored", "Right", "Median"].map((h, i) => <th key={i} scope="col" className="pb-2 pr-4 font-normal">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {groups.map(([name, es]) => (
            <tr key={name} className="border-t border-rule">
              <th scope="row" className="py-2 pr-6 text-left font-normal">{name}</th>
              <td className="py-2 pr-6 tabular-nums">{es.length}</td>
              <Cell s={summarize(es.map((e) => e.ret1d))} />
              <Cell s={summarize(es.map((e) => e.ret7d))} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Ret({ v, due }: { v: number | null; due: boolean }) {
  if (v == null) return <span className="text-muted">{due ? "no price" : "pending"}</span>;
  return <span className={v > 0 ? "text-long" : v < 0 ? "text-short" : ""}>{signed(v)}</span>;
}

export default async function TrackRecord() {
  const { startedAt, events } = await getTrackRecord();
  const scored = summarize(events.map((e) => e.ret1d)).n;

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 md:py-14">
      <header className="max-w-3xl">
        <Nav current="track" />
        <h1 className="mt-12 text-3xl md:text-5xl font-semibold leading-tight tracking-tight text-balance">{headline(events, startedAt)}</h1>
        <p className="mt-6 leading-relaxed">
          Every signal is recorded when it opens, with the price at that moment. One day and seven days later the return is measured
          in the signal&apos;s direction, from the same price source. A signal is right when that return is above zero.
          Nothing is removed afterwards.
        </p>
        {scored < MIN_SAMPLE && (
          <p className="mt-4 rounded-md border border-rule bg-panel px-4 py-3 text-sm">
            Early data: {scored} scored {scored === 1 ? "signal" : "signals"} so far, tracking since {startedAt ? new Date(startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "today"}.
            Treat any rate below {MIN_SAMPLE} signals as noise.
          </p>
        )}
      </header>

      <section aria-labelledby="groups-title" className="mt-14">
        <h2 id="groups-title" className="text-xl font-semibold">By group</h2>
        <p className="mt-1 mb-4 max-w-2xl text-sm text-muted">
          Returns exclude fees and slippage. &quot;Against Hyperliquid funding&quot; means the signal pointed the other way from the side paying funding when it opened.
        </p>
        <Groups events={events} />
      </section>

      <section aria-labelledby="events-title" className="mt-14">
        <h2 id="events-title" className="text-xl font-semibold">Every signal</h2>
        {events.length === 0 ? <p className="mt-3 text-muted">No signal has opened yet.</p> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead><tr className="text-left text-muted">
                <th scope="col" className="pb-2 pr-4 font-normal">Asset</th>
                <th scope="col" className="pb-2 pr-4 font-normal">Side</th>
                <th scope="col" className="pb-2 pr-4 font-normal">Opened</th>
                <th scope="col" className="pb-2 pr-4 font-normal hidden md:table-cell">Gap at open, peak</th>
                <th scope="col" className="pb-2 pr-4 font-normal hidden md:table-cell">Confidence</th>
                <th scope="col" className="pb-2 pr-4 font-normal hidden lg:table-cell">Status</th>
                <th scope="col" className="pb-2 pr-4 font-normal">1 day</th>
                <th scope="col" className="pb-2 font-normal">7 days</th>
              </tr></thead>
              <tbody>{events.map((e) => (
                <tr key={e.id} className="border-t border-rule">
                  <th scope="row" className="py-2 pr-4 text-left font-normal">
                    <Link href={`/asset/${e.assetId}`} className="font-semibold underline decoration-rule underline-offset-4 hover:decoration-ink">{e.symbol}</Link>
                  </th>
                  <td className={`py-2 pr-4 font-medium ${tone(e.direction)}`}>{e.direction}</td>
                  <td className="py-2 pr-4 whitespace-nowrap">{utc(e.openedAt)}</td>
                  <td className="py-2 pr-4 hidden md:table-cell">{Math.round(e.openGap)}, {Math.round(e.peakGap)}</td>
                  <td className="py-2 pr-4 hidden md:table-cell">{e.confidence}{e.posted && <span className="text-muted">, posted</span>}</td>
                  <td className="py-2 pr-4 hidden lg:table-cell">{e.closedAt ? `closed, ${CLOSE_REASON[e.closeReason ?? ""] ?? e.closeReason}` : "open"}</td>
                  <td className="py-2 pr-4 tabular-nums"><Ret v={e.ret1d} due={e.ret1dDue} /></td>
                  <td className="py-2 tabular-nums"><Ret v={e.ret7d} due={e.ret7dDue} /></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}
