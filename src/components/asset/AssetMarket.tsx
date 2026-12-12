import type { AssetPage } from "@/lib/asset.ts";
import { pct, signed, tone } from "@/lib/format.ts";
import { Facts } from "../ui/Facts.tsx";

/** Positioning counts beside the Hyperliquid market for the same asset. */
export function AssetMarket({ a }: { a: AssetPage }) {
  const l = a.latest, hl = a.hl;
  return (
    <div className="grid max-w-4xl gap-10 md:grid-cols-2">
      <div>
        <h2 className="font-semibold">Positioning</h2>
        <div className="mt-3">
          {l ? (
            <Facts items={[
              ["Top traders", <>{l.smartLongs} long, {l.smartShorts} short <span className="text-muted">(net {pct(l.smartNet)})</span></>],
              ["Everyone else", <>{l.restLongs} long, {l.restShorts} short <span className="text-muted">(net {pct(l.restNet)})</span></>],
              ["Gap", <span key="gap" className={`font-semibold ${tone(l.dir)}`}>{l.gap == null ? "n/a" : `${signed(l.gap)} points`}</span>],
              ["Confidence", l.confidence],
            ]} />
          ) : <p className="text-muted">Fewer than five traders hold {a.symbol} in the latest snapshot.</p>}
        </div>
      </div>
      <div>
        <h2 className="font-semibold">Hyperliquid {a.hlCoin && <span className="font-normal text-muted">{a.hlCoin}</span>}</h2>
        <div className="mt-3">
          {hl ? (
            <Facts items={[
              ["Funding", <>
                <span className={hl.marketClosed ? "text-muted" : tone(hl.fundingApr)}>{pct(hl.fundingApr)}</span> a year
                {hl.marketClosed && <span className="block text-sm text-muted">US market closed, funding unreliable</span>}
              </>],
              ["Open interest", <>{hl.oi == null ? "n/a" : `${Math.round(hl.oi).toLocaleString("en-US")} units`}{hl.oiChange24h != null && <span className="text-muted">, {pct(hl.oiChange24h, 1)} in 24h</span>}</>],
              ["Mark price", hl.markPx == null ? "n/a" : hl.markPx.toLocaleString("en-US", { maximumSignificantDigits: 6 })],
            ]} />
          ) : <p className="text-muted">{a.symbol} is not listed on Hyperliquid.</p>}
        </div>
      </div>
    </div>
  );
}
