import Link from "next/link";
import { Suspense } from "react";
import { getBoard } from "@/lib/board.ts";
import { signed } from "@/lib/format.ts";
import { CHANNEL_URL, assetPath } from "@/lib/site.ts";
import { ButtonLink } from "../ui/ButtonLink.tsx";
import { SideMark } from "../ui/Value.tsx";
import { AssetSearch } from "./AssetSearch.tsx";
import { Logo } from "./Logo.tsx";
import { Links, NavLinks } from "./NavLinks.tsx";

/** The product's navigation: a side rail on wide screens, a two-row header below that. */
export async function SiteRail() {
  const { rows } = await getBoard();
  const open = rows.filter((r) => r.openEvent);
  const assets = rows.map(({ slug, symbol, name, gap, dir }) => ({ slug, symbol, name, gap, dir }));

  return (
    <header className="bg-land">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3 px-5 pb-2 pt-3 md:px-8 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-y-5 lg:overflow-y-auto lg:px-4 lg:py-5">
      <div className="mr-auto lg:mr-0 lg:px-2"><Logo /></div>
      <AssetSearch assets={assets} />
      <nav aria-label="Site" className="order-last w-full lg:order-none">
        <Suspense fallback={<Links path={null} />}><NavLinks /></Suspense>
      </nav>

      <section aria-labelledby="rail-signals" className="hidden px-3 lg:block">
        <h2 id="rail-signals" className="text-sm font-semibold tracking-normal [font-stretch:100%]">Open signals</h2>
        {open.length ? (
          <ul className="mt-1.5 text-sm">
            {open.map((r) => (
              <li key={r.assetId} className="border-b border-land-edge">
                <Link href={assetPath(r.slug)} className="-mx-2 flex items-center gap-2 rounded-md px-2 py-2 transition-colors hover:bg-sand">
                  <SideMark dir={r.dir} /><span className="font-semibold">{r.symbol}</span><span className="ml-auto">{signed(r.gap)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1.5 text-sm">None right now.</p>}
      </section>

      <ButtonLink href={CHANNEL_URL} variant="signal" className="lg:mt-auto">
        <span className="sm:hidden">Alerts</span><span className="hidden sm:inline">Get Telegram alerts</span>
      </ButtonLink>
      </div>
    </header>
  );
}
