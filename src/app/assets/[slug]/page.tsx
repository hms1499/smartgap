import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAssetPage } from "@/lib/asset.ts";
import { describeGap } from "@/lib/signal.ts";
import { ASSET_CLASS } from "@/lib/format.ts";
import { GapRuler } from "@/components/charts/Dumbbell.tsx";
import { TimeChart } from "@/components/charts/TimeChart.tsx";
import { AssetMarket } from "@/components/asset/AssetMarket.tsx";
import { AssetSignals } from "@/components/asset/AssetSignals.tsx";
import { AssetHolders } from "@/components/asset/AssetHolders.tsx";
import { AssetPosts } from "@/components/asset/AssetPosts.tsx";
import { RelativeTime } from "@/components/ui/RelativeTime.tsx";
import { Section } from "@/components/ui/Section.tsx";
import { Side } from "@/components/ui/Value.tsx";

export async function generateMetadata({ params }: PageProps<"/assets/[slug]">): Promise<Metadata> {
  const a = await getAssetPage((await params).slug);
  return { title: a ? `${a.symbol}, top traders vs everyone else` : "Asset not found" };
}

export default function Page({ params }: PageProps<"/assets/[slug]">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading asset…</p>}>
      {params.then(({ slug }) => <Asset slug={slug} />)}
    </Suspense>
  );
}

const Loading = ({ what }: { what: string }) => <p className="text-muted">Loading {what} from Centaur…</p>;

async function Asset({ slug }: { slug: string }) {
  const a = await getAssetPage(slug);
  if (!a) notFound();
  const l = a.latest;
  const open = a.events.find((e) => !e.closedAt);

  return (
    <>
      <header className="max-w-4xl">
        <p className="text-heading font-semibold">{a.symbol} <span className="font-normal text-muted">{a.name}, {ASSET_CLASS[a.assetClass] ?? a.assetClass}</span></p>
        <h1 className="mt-4 text-title font-semibold text-balance md:text-display">
          {l?.gap != null ? describeGap(a.symbol, l.gap, l.restNet) : `Too few top traders hold ${a.symbol} to compare right now.`}
        </h1>
        {l && (
          <p className="mt-4 text-sm text-muted">
            Updated <RelativeTime iso={l.takenAt} />.{open && <> <Side dir={open.direction} /> signal open.</>}
          </p>
        )}
      </header>

      {l && <div className="mt-10"><GapRuler smart={l.smartNet} rest={l.restNet} gap={l.gap} dir={l.dir} /></div>}

      <div className="mt-14"><AssetMarket a={a} /></div>

      <Section id="history-title" title="Last 7 days" className="max-w-4xl"
        description={`Price from ${a.priceSource === "hl" ? "Hyperliquid" : "Centaur"}. One point every 15 minutes.`}>
        <TimeChart series={a.series} />
      </Section>

      <Section id="signals-title" title="Signals on this asset"><AssetSignals events={a.events} /></Section>

      <Section id="holders-title" title={`Who holds ${a.symbol}`}>
        <Suspense fallback={<Loading what="traders" />}><AssetHolders id={a.id} /></Suspense>
      </Section>

      <Section id="posts-title" title={`Latest calls on ${a.symbol}`} className="max-w-3xl">
        <Suspense fallback={<Loading what="posts" />}><AssetPosts id={a.id} /></Suspense>
      </Section>
    </>
  );
}
