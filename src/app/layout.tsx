import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { SiteHeader } from "@/components/layout/SiteHeader.tsx";
import { SiteFooter } from "@/components/layout/SiteFooter.tsx";
import { SITE_NAME, SITE_URL } from "@/lib/site.ts";
import "./globals.css";

const grotesk = Schibsted_Grotesk({ variable: "--font-grotesk", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: top traders vs everyone else`, template: `%s: ${SITE_NAME}` },
  description: "Where the best-performing traders on X and Telegram disagree with the rest, next to Hyperliquid funding.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${grotesk.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-5 focus:top-3 focus:z-10 focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-fog">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 pt-10 md:pt-16">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
