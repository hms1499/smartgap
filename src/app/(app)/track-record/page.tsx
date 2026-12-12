import type { Metadata } from "next";
import { getTrackRecord, type TrackEvent } from "@/lib/track.ts";
import { MIN_SAMPLE, summarize } from "@/lib/outcomes.ts";
import { longDate } from "@/lib/format.ts";
import { OutcomeGroups } from "@/components/track/OutcomeGroups.tsx";
import { SignalLog } from "@/components/track/SignalLog.tsx";
import { SampleMeter } from "@/components/track/SampleMeter.tsx";
import { Section } from "@/components/ui/Section.tsx";

export const metadata: Metadata = { title: "Track record" };

const DAY_MS = 86_400_000;

function headline(events: TrackEvent[], startedAt: string | null) {
  const s = summarize(events.map((e) => e.ret1d));
  if (s.n > 0) return `Signals were right ${s.hits} of ${s.n} times one day after opening.`;
  const first = events.filter((e) => !e.ret1dDue).map((e) => e.openedAt).sort()[0];
  if (first) return `No signal is a day old yet. The first one-day results arrive on ${longDate(new Date(Date.parse(first) + DAY_MS).toISOString())}.`;
  return `No signal has opened since tracking began${startedAt ? ` on ${longDate(startedAt)}` : ""}.`;
}

export default async function TrackRecord() {
  const { startedAt, events } = await getTrackRecord();
  const counted = events.filter((e) => !e.atLaunch), atLaunch = events.length - counted.length;
  const scored = summarize(counted.map((e) => e.ret1d)).n;

  return (
    <>
      <header className="grid gap-x-12 gap-y-8 xl:grid-cols-[minmax(0,1fr)_26rem] xl:items-end">
        <div>
          <h1 className="max-w-3xl text-title md:text-[2.5rem]">{headline(counted, startedAt)}</h1>
          <p className="mt-4 max-w-2xl leading-relaxed">
            Every signal is recorded when it opens, with the price at that moment. One day and seven days later the asset&apos;s move is
            compared with its market over the same time: BTC for crypto, the S&amp;P 500 for stocks. A signal is right when the asset beat its
            market after top traders were more long, or lagged it after they were more short. Nothing is removed afterwards.
          </p>
          {atLaunch > 0 && (
            <p className="mt-3 max-w-2xl leading-relaxed text-muted">
              {atLaunch} {atLaunch === 1 ? "gap was" : "gaps were"} already open when tracking began. {atLaunch === 1 ? "It is" : "They are"} listed below but not
              counted: a gap older than the record says nothing about what follows when one opens.
            </p>
          )}
        </div>
        <div>
          <SampleMeter scored={scored} />
          <p className="mt-1 text-sm text-muted">Tracking since {startedAt ? longDate(startedAt, true) : "today"}.{scored < MIN_SAMPLE && " Treat any rate until then as noise."}</p>
        </div>
      </header>

      <Section id="groups-title" title="By group"
        description={<>Returns exclude fees and slippage. &quot;Against the perp market&quot; means Hyperliquid funding leaned the other way when the signal opened. Signals opened near the default funding rate are in neither group.</>}>
        <OutcomeGroups events={counted} />
      </Section>

      <Section id="events-title" title="Every signal"
        description="BTC, the S&amp;P 500 and commodities have no market to compare with, so their own move counts. Not scored means there was no price at that time, or the market was closed and the price had not moved.">
        <SignalLog events={events} />
      </Section>
    </>
  );
}
