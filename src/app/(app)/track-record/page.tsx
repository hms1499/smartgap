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
  const scored = summarize(events.map((e) => e.ret1d)).n;

  return (
    <>
      <header className="grid gap-x-12 gap-y-8 xl:grid-cols-[minmax(0,1fr)_26rem] xl:items-end">
        <div>
          <h1 className="max-w-3xl text-title md:text-[2.5rem]">{headline(events, startedAt)}</h1>
          <p className="mt-4 max-w-2xl leading-relaxed">
            Every signal is recorded when it opens, with the price at that moment. One day and seven days later the return is measured
            in the signal&apos;s direction, from the same price source. A signal is right when that return is above zero.
            Nothing is removed afterwards.
          </p>
        </div>
        <div>
          <SampleMeter scored={scored} />
          <p className="mt-1 text-sm text-muted">Tracking since {startedAt ? longDate(startedAt, true) : "today"}.{scored < MIN_SAMPLE && " Treat any rate until then as noise."}</p>
        </div>
      </header>

      <Section id="groups-title" title="By group"
        description={<>Returns exclude fees and slippage. &quot;Against the perp market&quot; means Hyperliquid funding leaned the other way when the signal opened. Signals opened near the default funding rate are in neither group.</>}>
        <OutcomeGroups events={events} />
      </Section>

      <Section id="events-title" title="Every signal"><SignalLog events={events} /></Section>
    </>
  );
}
