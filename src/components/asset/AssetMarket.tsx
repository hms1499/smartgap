import type { AssetPage } from "@/lib/asset.ts";
import { pct, perpLean, signed } from "@/lib/format.ts";
import { Facts } from "../ui/Facts.tsx";
import { SideMark } from "../ui/Value.tsx";

export function PositioningFacts({ a }: { a: AssetPage }) {
  const l = a.latest;
  return (
    <section>
      <h2 className="mb-3 text-heading">Positioning</h2>
      {l ? (
        <Facts items={[
          ["Gap", <span key="gap" className="inline-flex items-center gap-1.5 font-semibold"><SideMark dir={l.dir} />{l.gap == null ? "n/a" : `${signed(l.gap)} points`}</span>],
          ["Top traders", `${l.smartLongs} long, ${l.smartShorts} short`],
          ["Everyone else", `${l.restLongs} long, ${l.restShorts} short`],
          ["Confidence", l.confidence],
        ]} />
      ) : <p className="text-sm text-muted">Fewer than five traders hold {a.symbol} in the latest snapshot.</p>}
    </section>
  );
}

export function HyperliquidFacts({ a }: { a: AssetPage }) {
  const hl = a.hl;
  return (
    <section>
      <h2 className="mb-3 text-heading">Hyperliquid</h2>
      {hl ? (
        <Facts items={[
          ["Market", a.hlCoin],
          ["Funding a year", <>
            <span className={hl.marketClosed ? "text-muted" : "font-semibold"}>{pct(hl.fundingApr)}</span>
            {hl.fundingApr != null && <span className="block text-micro text-muted">{hl.marketClosed ? "US market closed, unreliable" : `perp market ${perpLean(hl.fundingSide)}`}</span>}
          </>],
          ["Open interest", <>{hl.oi == null ? "n/a" : `${Math.round(hl.oi).toLocaleString("en-US")} units`}{hl.oiChange24h != null && <span className="block text-micro text-muted">{pct(hl.oiChange24h, 1)} in 24h</span>}</>],
          ["Mark price", hl.markPx == null ? "n/a" : hl.markPx.toLocaleString("en-US", { maximumSignificantDigits: 6 })],
        ]} />
      ) : <p className="text-sm text-muted">{a.symbol} is not listed on Hyperliquid.</p>}
    </section>
  );
}
