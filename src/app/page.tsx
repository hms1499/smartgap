import { getBoard, type BoardRow } from "@/lib/board.ts";
import { GAP_OPEN } from "@/lib/rules.ts";
import { describeGap } from "@/lib/signal.ts";
import { Dumbbell, fmt } from "./_components/Dumbbell.tsx";
import { Sparkline } from "./_components/Sparkline.tsx";
import { RelativeTime } from "./_components/RelativeTime.tsx";

const CHANNEL_URL = "https://t.me/smartgap_alerts";

const CLASS_LABEL: Record<string, string> = { crypto: "crypto", equities: "stock", commodities: "commodity", fx: "fx", other: "other" };

function headline(r: BoardRow) {
  return describeGap(r.symbol, r.gap ?? 0, r.restNet);
}

function Funding({ r }: { r: BoardRow }) {
  if (r.fundingApr == null) return <span className="text-muted">not on Hyperliquid</span>;
  return (
    <span>
      <span className={r.fundingApr >= 0 ? "text-long" : "text-short"}>{fmt(r.fundingApr)}</span>
      <span className="text-muted"> a year</span>
      {r.marketClosed && <span className="block text-sm text-muted">US market closed, funding unreliable</span>}
      {!r.marketClosed && r.contrarian && <span className="block text-sm font-medium">signal runs against funding</span>}
    </span>
  );
}

function Row({ r }: { r: BoardRow }) {
  const tone = r.dir === "long" ? "text-long" : r.dir === "short" ? "text-short" : "text-muted";
  return (
    <tr className="border-t border-rule align-middle">
      <th scope="row" className="py-3 pr-4 text-left font-normal">
        <span className="font-semibold">{r.symbol}</span>
        <span className="block text-sm text-muted">{CLASS_LABEL[r.assetClass] ?? r.assetClass}</span>
      </th>
      <td className="py-3 pr-4 w-[34%] min-w-40"><Dumbbell smart={r.smartNet} rest={r.restNet} dir={r.dir} /></td>
      <td className={`py-3 pr-4 text-right font-semibold tabular-nums whitespace-nowrap ${tone}`}>
        {r.gap == null ? "n/a" : `${r.gap > 0 ? "+" : ""}${Math.round(r.gap)}`}
        {r.openEvent && <span className="block text-sm font-normal">signal open</span>}
      </td>
      <td className="py-3 pr-4 hidden md:table-cell text-sm whitespace-nowrap">
        <span className="block">top {r.smartLongs} long, {r.smartShorts} short</span>
        <span className="block text-muted">rest {r.restLongs} long, {r.restShorts} short</span>
      </td>
      <td className="py-3 pr-4 hidden lg:table-cell text-sm">{r.confidence}</td>
      <td className="py-3 pr-4 hidden sm:table-cell text-sm"><Funding r={r} /></td>
      <td className="py-3 hidden md:table-cell"><Sparkline values={r.spark} /></td>
    </tr>
  );
}

function Table({ rows, caption }: { rows: BoardRow[]; caption: string }) {
  return (
    <table className="w-full border-collapse">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-left text-sm text-muted">
          <th scope="col" className="pb-2 pr-4 font-normal">Asset</th>
          <th scope="col" className="pb-2 pr-4 font-normal">Net position, short to long</th>
          <th scope="col" className="pb-2 pr-4 font-normal text-right">Gap</th>
          <th scope="col" className="pb-2 pr-4 font-normal hidden md:table-cell">Traders holding</th>
          <th scope="col" className="pb-2 pr-4 font-normal hidden lg:table-cell">Confidence</th>
          <th scope="col" className="pb-2 pr-4 font-normal hidden sm:table-cell">Hyperliquid funding</th>
          <th scope="col" className="pb-2 font-normal hidden md:table-cell whitespace-nowrap">Gap, 24h</th>
        </tr>
      </thead>
      <tbody>{rows.map((r) => <Row key={r.assetId} r={r} />)}</tbody>
    </table>
  );
}

export default async function Home() {
  const { takenAt, rows, smartCount } = await getBoard();
  const shown = rows.filter((r) => r.confidence !== "low");
  const thin = rows.filter((r) => r.confidence === "low");
  const hero = shown.find((r) => r.confidence === "high" && r.gap != null) ?? shown[0];

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 md:py-14">
      <header className="max-w-2xl">
        <p className="text-lg font-semibold">smartgap</p>
        <p className="mt-2 text-muted leading-relaxed">
          Where the best-performing traders on X and Telegram disagree with everyone else, set against what Hyperliquid perp
          traders are paying to hold the same side.
        </p>
        <p className="mt-3 text-sm text-muted">
          {takenAt ? <>Updated <RelativeTime iso={takenAt} />. {smartCount} top traders, refreshed every 15 minutes.</> : "Waiting for the first snapshot."}
        </p>
        <a href={CHANNEL_URL} className="mt-5 inline-block rounded-md bg-ink px-4 py-2 text-sm font-medium text-fog hover:bg-ink/85">
          Get alerts on Telegram
        </a>
        <p className="mt-2 text-sm text-muted">Posts only when five or more top traders break from the crowd.</p>
      </header>

      {hero && (
        <section aria-labelledby="hero-title" className="mt-12 md:mt-16">
          <h1 id="hero-title" className="text-3xl md:text-5xl font-semibold leading-tight tracking-tight max-w-4xl text-balance">
            {headline(hero)}
          </h1>
          <div className="mt-8 max-w-4xl">
            <Dumbbell smart={hero.smartNet} rest={hero.restNet} dir={hero.dir} size="hero" />
            <div className="mt-1 flex justify-between text-sm text-muted"><span>All short</span><span>Even</span><span>All long</span></div>
          </div>
          <p className="mt-6 max-w-2xl leading-relaxed">
            Top traders: {hero.smartLongs} long, {hero.smartShorts} short (net {fmt(hero.smartNet)}). Everyone else:{" "}
            {hero.restLongs} long, {hero.restShorts} short (net {fmt(hero.restNet)}).{" "}
            {hero.fundingApr != null && !hero.marketClosed && <>Hyperliquid funding is {fmt(hero.fundingApr)} a year.</>}
          </p>
        </section>
      )}

      <section aria-labelledby="board-title" className="mt-16">
        <h2 id="board-title" className="text-xl font-semibold">Every asset with enough top traders in it</h2>
        <p className="mt-2 max-w-2xl text-muted leading-relaxed">
          <svg viewBox="0 0 10 10" className="inline w-3 h-3 align-baseline" aria-hidden><circle cx="5" cy="5" r="4" fill="var(--color-ink)" /></svg>{" "}
          top traders,{" "}
          <svg viewBox="0 0 10 10" className="inline w-3 h-3 align-baseline" aria-hidden><circle cx="5" cy="5" r="3.5" fill="none" stroke="var(--color-ink)" strokeWidth="1.5" /></svg>{" "}
          everyone else. Gap is top traders&apos; net position minus everyone else&apos;s; a signal opens past {GAP_OPEN} points.
        </p>
        <div className="mt-6 overflow-x-auto">
          {shown.length ? <Table rows={shown} caption="Assets with at least three top traders holding" /> : <p className="text-muted">No asset has three or more top traders holding yet.</p>}
        </div>
      </section>

      {thin.length > 0 && (
        <details className="mt-10">
          <summary className="cursor-pointer text-muted">Show {thin.length} assets with fewer than three top traders</summary>
          <div className="mt-4 overflow-x-auto opacity-70"><Table rows={thin} caption="Assets with thin samples" /></div>
        </details>
      )}

      <footer className="mt-20 border-t border-rule pt-6 text-sm text-muted max-w-3xl leading-relaxed">
        <p>
          Top traders are the best fifth of tracked traders by median 30-day return this year, with at least 10 scored calls.
          Each trader counts once per asset. Positions come from public posts verified by Centaur; funding and prices from Hyperliquid,
          including HIP-3 markets for stocks and commodities.
        </p>
        <p className="mt-3">Alerts: <a href={CHANNEL_URL} className="underline">t.me/smartgap_alerts</a>. Data: Centaur and Hyperliquid. Not financial advice. Performance excludes fees and slippage.</p>
      </footer>
    </main>
  );
}
