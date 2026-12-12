import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AGREE } from "@/lib/map.ts";
import { MIN_SAMPLE } from "@/lib/outcomes.ts";
import { CONF_HIGH, CONF_MEDIUM, GAP_CLOSE, GAP_OPEN, OPEN_STREAK } from "@/lib/rules.ts";
import { MIN_HOLDERS_STORE, SMART_MIN_SCORED, SMART_TOP_PCT } from "@/lib/signal.ts";
import { CHANNEL_URL } from "@/lib/site.ts";

export const metadata: Metadata = { title: "About" };

const DEPTHS = [
  ["bg-sand", `Under ${AGREE} points`, "Top traders and everyone else agree"],
  ["bg-shoal", `${AGREE} to ${GAP_CLOSE}`, "A small difference. An open signal closes here"],
  ["bg-shelf", `${GAP_CLOSE} to ${GAP_OPEN}`, "A clear difference, not yet a signal"],
  ["bg-deep", `${GAP_OPEN} and over`, `A signal opens after ${OPEN_STREAK} snapshots in a row`],
];

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-x-12 gap-y-3 border-t border-rule py-9 lg:grid-cols-[15rem_minmax(0,40rem)]">
      <h2 id={id} className="text-heading">{title}</h2>
      <div className="space-y-4 leading-relaxed">{children}</div>
    </section>
  );
}

export default function About() {
  return (
    <>
      <h1 className="max-w-3xl text-title md:text-[2.5rem]">How smartgap works, and where it can be wrong</h1>
      <p className="mb-10 mt-4 max-w-2xl leading-relaxed">
        Most public callers agree with each other, so agreement says little. smartgap looks for the opposite: assets where traders with
        strong records hold a different position from everyone else.
      </p>

      <Part id="who" title="Who counts as a top trader">
        <p>
          Every trader with an open position is ranked by median 30-day return since 1 January. Those with fewer than {SMART_MIN_SCORED} scored
          calls are not ranked. The top {SMART_TOP_PCT}% are the top traders. Every other trader with an open position is everyone else.
        </p>
        <p>The list is rebuilt every 15 minutes, so a trader can join or drop out of it.</p>
      </Part>

      <Part id="gap" title="How the gap is measured">
        <p>
          Each trader has one vote per asset: long or short, whatever the size. Net position is longs minus shorts as a share of everyone
          holding, from −100% (all short) to +100% (all long). The gap is top traders&apos; net minus everyone else&apos;s. Positive means
          top traders lean more long.
        </p>
        <p>An asset appears once at least {MIN_HOLDERS_STORE} traders hold it. The colours on the map and the bars follow the size of the gap:</p>
        <dl className="text-sm">
          {DEPTHS.map(([fill, range, meaning]) => (
            <div key={range} className="grid grid-cols-[2.5rem_7.5rem_minmax(0,1fr)] items-center gap-x-4 border-t border-rule py-2">
              <span aria-hidden className={`h-6 rounded-sm ${fill}`} />
              <dt className="font-semibold">{range}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      </Part>

      <Part id="confidence" title="Confidence">
        <p>
          Confidence is the number of holders on the thinner side. High means at least {CONF_HIGH} top traders and {CONF_HIGH} others. Medium
          means at least {CONF_MEDIUM} of each. Anything thinner never opens a signal. Only high-confidence signals are posted
          to <a href={CHANNEL_URL} className="link">Telegram</a>; one that opens on a thinner sample is posted if it gets there later.
        </p>
      </Part>

      <Part id="funding" title="Hyperliquid funding">
        <p>
          Funding shows which side of the perp market is paying to stay in its position. Longs pay a default rate even in a balanced market:
          about 11% a year on Hyperliquid, and half that on its stock and commodity perps. smartgap calls funding near that rate neutral. The perp market
          leans long when funding is more than twice the default, and short when it is below zero.
        </p>
        <p>Stock and commodity perps trade around the clock, but their funding is unreliable while the US market is closed. It is greyed out then.</p>
      </Part>

      <Part id="limits" title="What to be careful about">
        <p>
          The idea that a wide gap predicts returns is unproven. The <Link href="/track-record" className="link">track record</Link> exists
          to test it, and a hit rate on fewer than {MIN_SAMPLE} scored signals is noise.
        </p>
        <p>Samples are small. Few assets have five or more top traders in them, so one person changing their mind can move a gap by many points.</p>
        <p>Positions come from what traders post in public, not from their wallets. Someone may hold more, less, or the opposite.</p>
        <p>Positions can be old. Many have been open for months, so each asset page shows when every trader opened theirs.</p>
        <p>Returns exclude fees and slippage. Nothing here is financial advice.</p>
      </Part>

      <Part id="sources" title="Sources">
        <p>
          Positions and trader scores come from <a href="https://www.centaur.io" className="link">Centaur</a>, which verifies public posts on X and
          Telegram. Funding, open interest and prices come from <a href="https://hyperliquid.xyz" className="link">Hyperliquid</a>; assets it does not
          list use Centaur&apos;s price. smartgap links to posts and never stores or shows their text.
        </p>
      </Part>
    </>
  );
}
