import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAssetHolders, getAssetPage, getAssetPosts, type AssetPage, type Holder, type Holders } from "@/lib/asset.ts";
import { describeGap } from "@/lib/signal.ts";
import { Dumbbell, fmt } from "../../_components/Dumbbell.tsx";
import { TimeChart } from "../../_components/TimeChart.tsx";
import { RelativeTime } from "../../_components/RelativeTime.tsx";
import { Footer, CHANNEL_URL } from "../../_components/Footer.tsx";

const CLASS_LABEL: Record<string, string> = { crypto: "crypto", equities: "stock", commodities: "commodity", fx: "fx", other: "other" };
const CLOSE_REASON: Record<string, string> = { gap_closed: "gap narrowed", flipped: "flipped", disappeared: "dropped out" };
const utc = (iso: string) => iso.replace("T", " ").slice(0, 16) + " UTC";
const signed = (v: number | null, digits = 0) => (v == null ? "n/a" : `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`);
const tone = (dir: string | null) => (dir === "long" ? "text-long" : dir === "short" ? "text-short" : "text-muted");

export default function Page({ params }: PageProps<"/asset/[id]">) {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10 md:py-14">
      <nav className="text-sm"><Link href="/" className="text-muted underline">All assets</Link></nav>
      <Suspense fallback={<p className="mt-10 text-muted">Loading asset…</p>}>
        {params.then(({ id }) => <Asset id={Number(id)} />)}
      </Suspense>
      <Footer />
    </main>
  );
}

async function Asset({ id }: { id: number }) {
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const a = await getAssetPage(id);
  if (!a) notFound();
  const l = a.latest;

  return (
    <>
      <header className="mt-8 max-w-4xl">
        <p className="text-lg font-semibold">{a.symbol} <span className="font-normal text-muted">{a.name}, {CLASS_LABEL[a.assetClass] ?? a.assetClass}</span></p>
        <h1 className="mt-4 text-3xl md:text-5xl font-semibold leading-tight tracking-tight text-balance">
          {l?.gap != null ? describeGap(a.symbol, l.gap, l.restNet) : `Too few top traders hold ${a.symbol} to compare right now.`}
        </h1>
        {l && (
          <p className="mt-4 text-sm text-muted">
            Confidence {l.confidence}. Updated <RelativeTime iso={l.takenAt} />.{" "}
            {a.events.some((e) => !e.closedAt) && <span className={`font-medium ${tone(a.events.find((e) => !e.closedAt)!.direction)}`}>Signal open.</span>}
          </p>
        )}
      </header>

      {l && (
        <section aria-label="Positioning" className="mt-8 max-w-4xl">
          <Dumbbell smart={l.smartNet} rest={l.restNet} dir={l.dir} size="hero" />
          <div className="mt-1 flex justify-between text-sm text-muted"><span>All short</span><span>Even</span><span>All long</span></div>
        </section>
      )}

      <section aria-label="Numbers" className="mt-10 grid gap-8 md:grid-cols-2 max-w-4xl">
        <div>
          <h2 className="font-semibold">Positioning</h2>
          {l ? (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
              <dt className="text-muted">Top traders</dt><dd>{l.smartLongs} long, {l.smartShorts} short (net {fmt(l.smartNet)})</dd>
              <dt className="text-muted">Everyone else</dt><dd>{l.restLongs} long, {l.restShorts} short (net {fmt(l.restNet)})</dd>
              <dt className="text-muted">Gap</dt><dd className={`font-semibold ${tone(l.dir)}`}>{l.gap == null ? "n/a" : `${l.gap > 0 ? "+" : ""}${Math.round(l.gap)} points`}</dd>
            </dl>
          ) : <p className="mt-3 text-muted">Fewer than five traders hold {a.symbol} in the latest snapshot.</p>}
        </div>
        <div>
          <h2 className="font-semibold">Hyperliquid {a.hlCoin && <span className="font-normal text-muted">{a.hlCoin}</span>}</h2>
          {a.hl ? (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
              <dt className="text-muted">Funding</dt>
              <dd>
                <span className={(a.hl.fundingApr ?? 0) >= 0 ? "text-long" : "text-short"}>{signed(a.hl.fundingApr)}</span> a year
                {a.hl.marketClosed && <span className="block text-sm text-muted">US market closed, funding unreliable</span>}
              </dd>
              <dt className="text-muted">Open interest</dt>
              <dd>{a.hl.oi == null ? "n/a" : `${Math.round(a.hl.oi).toLocaleString("en-US")} units`}{a.hl.oiChange24h != null && <span className="text-muted">, {signed(a.hl.oiChange24h, 1)} in 24h</span>}</dd>
              <dt className="text-muted">Mark price</dt><dd>{a.hl.markPx == null ? "n/a" : a.hl.markPx.toLocaleString("en-US", { maximumSignificantDigits: 6 })}</dd>
            </dl>
          ) : <p className="mt-3 text-muted">{a.symbol} is not listed on Hyperliquid.</p>}
        </div>
      </section>

      <section aria-labelledby="history-title" className="mt-14 max-w-4xl">
        <h2 id="history-title" className="text-xl font-semibold">Last 7 days</h2>
        <p className="mt-1 text-sm text-muted">Price from {a.priceSource === "hl" ? "Hyperliquid" : "Centaur"}. One point every 15 minutes.</p>
        <div className="mt-4"><TimeChart series={a.series} /></div>
      </section>

      <Signals events={a.events} />

      <section aria-labelledby="holders-title" className="mt-14">
        <h2 id="holders-title" className="text-xl font-semibold">Who holds {a.symbol}</h2>
        <Suspense fallback={<p className="mt-3 text-muted">Loading traders from Centaur…</p>}><Holders id={a.id} /></Suspense>
      </section>

      <section aria-labelledby="posts-title" className="mt-14 max-w-3xl">
        <h2 id="posts-title" className="text-xl font-semibold">Latest calls on {a.symbol}</h2>
        <Suspense fallback={<p className="mt-3 text-muted">Loading posts from Centaur…</p>}><Posts id={a.id} /></Suspense>
      </section>

      <p className="mt-14"><a href={CHANNEL_URL} className="underline">Get alerts on Telegram</a> when five or more top traders break from the crowd.</p>
    </>
  );
}

function Signals({ events }: { events: AssetPage["events"] }) {
  return (
    <section aria-labelledby="signals-title" className="mt-14">
      <h2 id="signals-title" className="text-xl font-semibold">Signals on this asset</h2>
      {events.length === 0 ? <p className="mt-3 text-muted">No signal has opened yet. One opens when the gap passes 40 points for two snapshots in a row.</p> : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead><tr className="text-left text-muted">
              <th scope="col" className="pb-2 pr-4 font-normal">Opened</th><th scope="col" className="pb-2 pr-4 font-normal">Side</th>
              <th scope="col" className="pb-2 pr-4 font-normal">Gap at open, peak</th><th scope="col" className="pb-2 pr-4 font-normal">Status</th>
              <th scope="col" className="pb-2 pr-4 font-normal">1 day</th><th scope="col" className="pb-2 font-normal">7 days</th>
            </tr></thead>
            <tbody>{events.map((e) => (
              <tr key={e.id} className="border-t border-rule">
                <td className="py-2 pr-4 whitespace-nowrap">{utc(e.openedAt)}</td>
                <td className={`py-2 pr-4 font-medium ${tone(e.direction)}`}>{e.direction}</td>
                <td className="py-2 pr-4">{Math.round(e.openGap)}, {Math.round(e.peakGap)} <span className="text-muted">({e.confidence})</span></td>
                <td className="py-2 pr-4">{e.closedAt ? `closed ${utc(e.closedAt)}, ${CLOSE_REASON[e.closeReason ?? ""] ?? e.closeReason}` : "open"}</td>
                <td className="py-2 pr-4">{e.ret1d != null ? signed(e.ret1d, 2) : <span className="text-muted">{e.ret1dDue ? "no price" : "pending"}</span>}</td>
                <td className="py-2">{e.ret7d != null ? signed(e.ret7d, 2) : <span className="text-muted">{e.ret7dDue ? "no price" : "pending"}</span>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function HolderRows({ rows }: { rows: Holder[] }) {
  return (
    <table className="w-full border-collapse text-sm">
      <thead><tr className="text-left text-muted">
        <th scope="col" className="pb-2 pr-4 font-normal">Trader</th><th scope="col" className="pb-2 pr-4 font-normal">Side</th>
        <th scope="col" className="pb-2 pr-4 font-normal text-right">30-day win rate</th><th scope="col" className="pb-2 pr-4 font-normal text-right">30-day median return</th>
        <th scope="col" className="pb-2 font-normal text-right hidden sm:table-cell">Scored calls</th>
      </tr></thead>
      <tbody>{rows.map((h) => (
        <tr key={h.traderId} className="border-t border-rule">
          <td className="py-2 pr-4">
            {h.profileUrl ? <a href={h.profileUrl} className="underline" rel="noopener">{h.name}</a> : h.name}
            {h.platform && <span className="text-muted"> on {h.platform === "X" ? "X" : "Telegram"}</span>}
          </td>
          <td className={`py-2 pr-4 font-medium ${tone(h.direction)}`}>{h.direction}</td>
          <td className="py-2 pr-4 text-right tabular-nums">{h.winRate30d == null ? "n/a" : `${Math.round(h.winRate30d)}%`}</td>
          <td className="py-2 pr-4 text-right tabular-nums">{signed(h.median30d, 1)}</td>
          <td className="py-2 text-right tabular-nums hidden sm:table-cell">{h.scored30d}</td>
        </tr>
      ))}</tbody>
    </table>
  );
}

async function Holders({ id }: { id: number }) {
  let data: Holders;
  try { data = await getAssetHolders(id); } catch { return <p className="mt-3 text-muted">Centaur did not respond. Reload in a minute.</p>; }
  if (!data.rosterKnown) return <p className="mt-3 text-muted">The top-trader list is being rebuilt. Check back after the next update.</p>;
  const top = data.holders.filter((h) => h.isTop), rest = data.holders.filter((h) => !h.isTop);
  return (
    <>
      <p className="mt-1 text-sm text-muted">Live from Centaur. {top.length} top traders and {rest.length} others hold a position now.</p>
      <h3 className="mt-5 font-semibold">Top traders</h3>
      <div className="mt-2 overflow-x-auto">{top.length ? <HolderRows rows={top} /> : <p className="text-muted">No top trader holds this asset right now.</p>}</div>
      {rest.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer text-muted">Show the other {rest.length} traders</summary>
          <div className="mt-3 overflow-x-auto"><HolderRows rows={rest} /></div>
        </details>
      )}
    </>
  );
}

async function Posts({ id }: { id: number }) {
  let posts;
  try { posts = await getAssetPosts(id); } catch { return <p className="mt-3 text-muted">Centaur did not respond. Reload in a minute.</p>; }
  if (!posts.length) return <p className="mt-3 text-muted">No calls on this asset in the last 7 days.</p>;
  return (
    <ul className="mt-4 divide-y divide-rule border-y border-rule">
      {posts.map((p) => (
        <li key={p.id} className="flex flex-wrap items-baseline gap-x-3 py-2 text-sm">
          <span className="font-medium">{p.trader}</span>
          {p.directions.map((d) => <span key={d} className={tone(d)}>{d}</span>)}
          <span className="text-muted">{utc(p.writtenAt)}</span>
          {p.url && <a href={p.url} className="ml-auto underline" rel="noopener">Open post on {p.platform === "X" ? "X" : "Telegram"}</a>}
        </li>
      ))}
    </ul>
  );
}
