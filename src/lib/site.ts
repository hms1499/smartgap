// Site-wide constants shared by pages and the Telegram alerts.
export const SITE_NAME = "smartgap";
export const SITE_URL = process.env.PUBLIC_BASE_URL || "https://smartgap-puce.vercel.app";
export const CHANNEL_URL = "https://t.me/smartgap_alerts";

export const NAV = [
  { href: "/board", label: "Board" },
  { href: "/track-record", label: "Track record" },
  { href: "/about", label: "About" },
];

export const hlMarketUrl = (coin: string) => `https://app.hyperliquid.xyz/trade/${coin}`;
export const assetPath = (slug: string) => `/assets/${slug}`;
