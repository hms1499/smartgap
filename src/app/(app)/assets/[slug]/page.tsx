import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAssetPage } from "@/lib/asset.ts";
import { BENCHMARK_NAME, benchmarkSlug } from "@/lib/outcomes.ts";
import { describeGap } from "@/lib/signal.ts";
import { ASSET_CLASS, utc } from "@/lib/format.ts";
import { AssetHolders, WhoDisagrees } from "@/components/asset/AssetHolders.tsx";
import { HyperliquidFacts, PositioningFacts } from "@/components/asset/AssetMarket.tsx";
import { AssetPosts } from "@/components/asset/AssetPosts.tsx";
import { AssetSignals } from "@/components/asset/AssetSignals.tsx";
import { HistoryChart } from "@/components/charts/HistoryChart.tsx";
import { GapScaleLarge } from "@/components/map/GapScale.tsx";
import { RelativeTime } from "@/components/ui/RelativeTime.tsx";
import { Section } from "@/components/ui/Section.tsx";
import { Skeleton } from "@/components/ui/Skeleton.tsx";
import { SideMark } from "@/components/ui/Value.tsx";

export async function generateMetadata({ params }: PageProps<"/assets/[slug]">): Promise<Metadata> {
  const a = await getAssetPage((await params).slug);
  return { title: a ? `${a.symbol}, top traders vs everyone else` : "Asset not found" };
}

export default function Page({ params }: PageProps<"/assets/[slug]">) {
  return (
    <Suspense fallback={<><Skeleton rows={2} label="Loading asset" /><Skeleton className="mt-10" rows={8} /></>}>
      {params.then(({ slug }) => <Asset slug={slug} />)}
    </Suspense>
  );
}

async function Asset({ slug }: { slug: string }) {
  const a = await getAssetPage(slug);
  if (!a) notFound();
  const l = a.latest;
  const full = !a.series.length || a.series.at(-1)!.t - a.series[0].t > 6.9 * 86_400_000; // until then, name the real start
  const open = a.events.find((e) => !e.closedAt);
  const market = benchmarkSlug(a.assetClass, a.slug);

  return (
    <>
      <header>
        <h1 className="max-w-3xl text-title md:text-[2.5rem]">
          {l?.gap != null ? describeGap(a.symbol, l.gap, l.restNet) : `Too few top traders hold ${a.symbol} to compare right now.`}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
          {open && <p className="flex items-center gap-2 font-semibold text-signal"><SideMark dir={open.direction} className="size-3" />Signal open</p>}
          <p><span className="font-semibold">{a.symbol}</span> {a.name}, {ASSET_CLASS[a.assetClass] ?? a.assetClass}</p>
          {l && <p className="text-muted">Updated <RelativeTime iso={l.takenAt} /></p>}
        </div>
        {l?.smartNet != null && <div className="mt-5 min-h-14"><Suspense><WhoDisagrees id={a.id} first={l.dir ?? "long"} /></Suspense></div>}
      </header>

      <div className="mt-8 grid gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          {l && <GapScaleLarge smart={l.smartNet} rest={l.restNet} />}
          <Section id="history-title" title={full ? "Last 7 days" : `History since ${utc(new Date(a.series[0].t).toISOString())}`} className={l ? "" : "!mt-0"}
            description={`Price from ${a.priceSource === "hl" ? "Hyperliquid" : "Centaur"}, one point every 15 minutes.`}>
            <HistoryChart series={a.series} events={a.events} />
          </Section>
        </div>
        <div className="grid content-start gap-x-12 gap-y-10 sm:grid-cols-2 xl:grid-cols-1">
          <PositioningFacts a={a} />
          <HyperliquidFacts a={a} />
        </div>
      </div>

      <Section id="signals-title" title={`Signals on ${a.symbol}`}
        description={a.events.length > 0 && <>Returns are in the direction top traders leaned{market && `, minus the move of ${BENCHMARK_NAME[market]} over the same time`}.</>}><AssetSignals events={a.events} /></Section>

      <div className="grid gap-x-12 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Section id="holders-title" title={`Who holds ${a.symbol}`} className="min-w-0">
          <Suspense fallback={<Skeleton rows={8} label="Loading traders from Centaur" />}><AssetHolders id={a.id} /></Suspense>
        </Section>
        <Section id="posts-title" title="Latest calls" className="min-w-0">
          <Suspense fallback={<Skeleton rows={8} label="Loading posts from Centaur" />}><AssetPosts id={a.id} /></Suspense>
        </Section>
      </div>
    </>
  );
}
