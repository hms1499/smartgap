import type { Metadata } from "next";
import { getTrackRecord, type TrackEvent } from "@/lib/track.ts";
import { summarize } from "@/lib/outcomes.ts";
import { longDate } from "@/lib/format.ts";
import { OutcomeGroups } from "@/components/track/OutcomeGroups.tsx";
import { SignalLog } from "@/components/track/SignalLog.tsx";
import { Notice } from "@/components/ui/Notice.tsx";
import { Section } from "@/components/ui/Section.tsx";

export const metadata: Metadata = { title: "Track record" };

const MIN_SAMPLE = 20;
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
      <header className="max-w-4xl">
        <h1 className="text-title font-semibold text-balance md:text-display">{headline(events, startedAt)}</h1>
        <p className="mt-6 max-w-2xl leading-relaxed">
          Every signal is recorded when it opens, with the price at that moment. One day and seven days later the return is measured
          in the signal&apos;s direction, from the same price source. A signal is right when that return is above zero.
          Nothing is removed afterwards.
        </p>
        {scored < MIN_SAMPLE && (
          <Notice className="mt-6">
            Early data: {scored} scored {scored === 1 ? "signal" : "signals"} so far, tracking since {startedAt ? longDate(startedAt, true) : "today"}.
            Treat any rate below {MIN_SAMPLE} signals as noise.
          </Notice>
        )}
      </header>

      <Section id="groups-title" title="By group"
        description={<>Returns exclude fees and slippage. &quot;Against Hyperliquid funding&quot; means the signal pointed away from the side paying funding when it opened.</>}>
        <OutcomeGroups events={events} />
      </Section>

      <Section id="events-title" title="Every signal"><SignalLog events={events} /></Section>
    </>
  );
}
