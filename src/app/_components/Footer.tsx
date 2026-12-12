export const CHANNEL_URL = "https://t.me/smartgap_alerts";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-rule pt-6 text-sm text-muted max-w-3xl leading-relaxed">
      <p>
        Top traders are the best fifth of tracked traders by median 30-day return this year, with at least 10 scored calls.
        Each trader counts once per asset. Positions come from public posts verified by Centaur; funding and prices from Hyperliquid,
        including HIP-3 markets for stocks and commodities.
      </p>
      <p className="mt-3">
        Alerts: <a href={CHANNEL_URL} className="underline">t.me/smartgap_alerts</a>. Data: Centaur and Hyperliquid. Not financial advice.
        Performance excludes fees and slippage.
      </p>
    </footer>
  );
}
