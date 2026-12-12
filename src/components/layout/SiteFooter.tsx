import Link from "next/link";
import { CHANNEL_URL, NAV } from "@/lib/site.ts";

export function SiteFooter() {
  return (
    <footer className="flex flex-wrap justify-between gap-x-12 gap-y-5 text-sm">
      <div className="max-w-xl space-y-1 leading-relaxed">
        <p>Positions from public posts on X and Telegram, verified by <a href="https://www.centaur.io" className="link">Centaur</a>. Funding and prices from <a href="https://hyperliquid.xyz" className="link">Hyperliquid</a>.</p>
        <p>Not financial advice. Returns exclude fees and slippage.</p>
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {NAV.map(({ href, label }) => <li key={href}><Link href={href} className="link">{label}</Link></li>)}
        <li><a href={CHANNEL_URL} className="link">Telegram channel</a></li>
      </ul>
    </footer>
  );
}
