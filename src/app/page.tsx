import Link from "next/link";
import { formatAlert } from "@/lib/alerts.ts";
import { getBoard } from "@/lib/board.ts";
import { longDate, utc } from "@/lib/format.ts";
import { summarize } from "@/lib/outcomes.ts";
import { CONF_HIGH, GAP_OPEN } from "@/lib/rules.ts";
import { leaning } from "@/lib/signal.ts";
import { CHANNEL_URL, SITE_URL, assetPath } from "@/lib/site.ts";
import { getTrackRecord } from "@/lib/track.ts";
import { GapMeasured } from "@/components/landing/GapMeasured.tsx";
import { LandingHeader } from "@/components/landing/LandingHeader.tsx";
import { SiteFooter } from "@/components/layout/SiteFooter.tsx";
import { DepthMap } from "@/components/map/DepthMap.tsx";
import { SampleMeter } from "@/components/track/SampleMeter.tsx";
import { ButtonLink } from "@/components/ui/ButtonLink.tsx";
import { RelativeTime } from "@/components/ui/RelativeTime.tsx";
import { Return, Side } from "@/components/ui/Value.tsx";

export default async function Landing() {
  const [{ rows, takenAt }, { events, startedAt }] = await Promise.all([getBoard(), getTrackRecord()]);
  const plotted = rows.filter((r) => r.confidence !== "low");
  // The best-sampled wide gap: the example has to be one a reader can trust.
  const example = plotted.find((r) => r.confidence === "high" && r.gap != null);
  // The map spells out one signal: the one with the most holders behind it.
  const holders = (r: (typeof rows)[number]) => r.smartLongs + r.smartShorts + r.restLongs + r.restShorts;
  const explain = plotted.filter((r) => r.openEvent && r.smartNet != null && r.restNet != null).sort((a, b) => holders(b) - holders(a))[0];
  // Prefer a gap the channel would really post; otherwise the caption says this one has not been sent.
  const alert = plotted.find((r) => r.confidence === "high" && Math.abs(r.gap ?? 0) >= GAP_OPEN) ?? example;
  const sendable = Math.abs(alert?.gap ?? 0) >= GAP_OPEN;
  const scored = summarize(events.map((e) => e.ret1d)).n;

  return (
    <>
      <div className="bg-land">
        <LandingHeader />
        <section aria-labelledby="hero" className="mx-auto grid max-w-[84rem] gap-x-16 gap-y-5 px-5 pb-7 pt-3 md:gap-y-7 md:px-10 md:pb-12 md:pt-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-end">
          <h1 id="hero" className="text-[2.75rem] leading-none tracking-[-0.035em] md:text-[4rem] xl:text-display">See where top traders break from the crowd</h1>
          <div>
            <p className="max-w-md text-[1.0625rem] leading-relaxed">
              smartgap scores about 300 traders who post on X and Telegram, then measures how far the best of them stand from everyone else.
              Every asset, every 15 minutes.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5 sm:mt-6 sm:gap-3">
              <ButtonLink href="/board" size="lg">Open the board</ButtonLink>
              <ButtonLink href={CHANNEL_URL} variant="secondary" size="lg">Get Telegram alerts</ButtonLink>
            </div>
          </div>
        </section>
      </div>

      <main id="main">
        {example && <GapMeasured row={example} />}

        {takenAt && (
          <section aria-labelledby="map" className="py-20 md:py-28">
            <div className="mx-auto grid max-w-[84rem] gap-x-16 gap-y-5 px-5 pb-8 md:px-10 md:pb-10 lg:grid-cols-2 lg:items-end">
              <h2 id="map" className="max-w-xl text-[2rem] leading-[1.1] md:text-[2.5rem]">Where top traders and everyone else disagree right now</h2>
              <p className="max-w-xl leading-relaxed">
                Each dot is an asset. On the sand strip both groups hold the same view. The further a dot sits from it, the wider the gap:
                above, top traders are more long; below, more short. Past {GAP_OPEN} points a signal opens, ringed in magenta.
              </p>
            </div>
            <DepthMap rows={plotted} explain={explain?.assetId} sink className="h-[27rem] md:h-[32rem]" />
            {/* Phones have no room for this sentence on the map itself */}
            {explain && <p className="px-5 pt-4 md:hidden"><b className="font-semibold">{explain.symbol}:</b> everyone else is {leaning(explain.restNet!)}, top traders are {leaning(explain.smartNet!)}.</p>}
            <p className="mx-auto max-w-[84rem] px-5 pt-4 text-sm text-muted md:px-10">Live positions, updated <RelativeTime iso={takenAt} />.</p>
          </section>
        )}

        {alert && (
          <section aria-labelledby="alerts" className="bg-ink text-paper">
            <div className="mx-auto grid max-w-[84rem] items-center gap-x-16 gap-y-10 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-2">
              <div>
                <h2 id="alerts" className="max-w-lg text-[2rem] leading-[1.1] md:text-[2.5rem]">You hear about it when the gap opens, not when you check</h2>
                <p className="mt-5 max-w-lg leading-relaxed text-shoal">
                  The public Telegram channel posts when a gap passes {GAP_OPEN} points with at least {CONF_HIGH} top traders in it, or when it flips side.
                  Each message links to the asset page, where you can see who holds what and open their original posts.
                </p>
                <ButtonLink href={CHANNEL_URL} variant="signal" size="lg" className="mt-8">Get Telegram alerts</ButtonLink>
              </div>
              <figure className="justify-self-stretch lg:justify-self-end">
                <p className="max-w-md whitespace-pre-line break-words rounded-xl bg-paper p-5 text-[0.9375rem] leading-relaxed text-ink">
                  {formatAlert({ ...alert, flipped: false, gap: alert.gap!, url: SITE_URL + assetPath(alert.slug) })}
                </p>
                <figcaption className="mt-3 max-w-md text-sm text-shelf">The message format, filled with {alert.symbol}&apos;s current numbers.{!sendable && ` No high-confidence gap is past ${GAP_OPEN} points right now, so this one has not been sent.`}</figcaption>
              </figure>
            </div>
          </section>
        )}

        <section aria-labelledby="record" className="mx-auto grid max-w-[84rem] gap-x-16 gap-y-10 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-2">
          <div>
            <h2 id="record" className="max-w-lg text-[2rem] leading-[1.1] md:text-[2.5rem]">Does a wide gap predict returns? It is not proven yet</h2>
            <p className="mt-5 max-w-lg leading-relaxed">
              So smartgap keeps score in public. Every signal is stored with its opening price, then measured one and seven days later.
              Losing signals stay on the page.
            </p>
            <ButtonLink href="/track-record" variant="secondary" className="mt-7">See every signal</ButtonLink>
          </div>
          <div>
            <SampleMeter scored={scored} />
            <p className="mt-1 text-sm text-muted">{events.length} {events.length === 1 ? "signal" : "signals"} recorded{startedAt && ` since ${longDate(startedAt, true)}`}. The latest:</p>
            <ul className="mt-4 text-sm">
              {events.slice(0, 5).map((e) => (
                <li key={e.id} className="grid grid-cols-[4.5rem_4.5rem_minmax(0,1fr)_auto] gap-x-3 border-t border-rule py-2.5">
                  <Link href={assetPath(e.slug)} className="link justify-self-start font-semibold">{e.symbol}</Link>
                  <Side dir={e.direction} />
                  <span>{Math.round(e.openGap)} points <span className="text-muted max-sm:hidden">at open, {utc(e.openedAt)}</span></span>
                  <span><span className="text-muted">1 day:</span> <Return value={e.ret1d} due={e.ret1dDue} /></span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <div className="bg-land">
        <div className="mx-auto max-w-[84rem] px-5 pb-10 pt-16 md:px-10 md:pt-20">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <h2 className="max-w-2xl text-[2rem] leading-[1.05] md:text-[3rem]">No account and no wallet. The board is open.</h2>
            <ButtonLink href="/board" size="lg">Open the board</ButtonLink>
          </div>
          <div className="mt-16 border-t border-land-edge pt-6"><SiteFooter /></div>
        </div>
      </div>
    </>
  );
}
