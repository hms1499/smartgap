import Link from "next/link";
import { CHANNEL_URL, NAV } from "@/lib/site.ts";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-rule">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 text-sm text-muted md:grid-cols-[2fr_1fr]">
        <div className="max-w-2xl space-y-3 leading-relaxed">
          <p>
            Top traders are the best fifth of tracked traders by median 30-day return this year, with at least 10 scored calls.
            Each trader counts once per asset. Positions come from public posts on X and Telegram verified by Centaur; funding
            and prices from Hyperliquid, including HIP-3 markets for stocks and commodities.
          </p>
          <p>Not financial advice. Returns exclude fees and slippage.</p>
        </div>
        <ul className="space-y-2">
          {NAV.map(({ href, label }) => <li key={href}><Link href={href} className="link">{label}</Link></li>)}
          <li><a href={CHANNEL_URL} className="link">Telegram channel</a></li>
          <li>Data: <a href="https://www.centaur.io" className="link">Centaur</a> and <a href="https://hyperliquid.xyz" className="link">Hyperliquid</a></li>
        </ul>
      </div>
    </footer>
  );
}
