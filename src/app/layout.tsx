import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/site.ts";
import "./globals.css";

const mona = Mona_Sans({ variable: "--font-mona", subsets: ["latin", "latin-ext"], axes: ["wdth"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: top traders vs everyone else`, template: `%s: ${SITE_NAME}` },
  description: "Where the best-performing traders on X and Telegram disagree with the rest, next to Hyperliquid funding.",
};

export const viewport: Viewport = { themeColor: "#f2d27a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mona.variable} antialiased`}>
      <body>
        <a href="#main" className="sr-only z-50 rounded-md bg-ink px-3 py-2 text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-3">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
