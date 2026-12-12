import Link from "next/link";
import { Suspense } from "react";
import { CHANNEL_URL, SITE_NAME } from "@/lib/site.ts";
import { ButtonLink } from "../ui/ButtonLink.tsx";
import { Links, NavLinks } from "./NavLinks.tsx";

/** The mark: a top-trader dot and a crowd ring, held apart. */
function Mark() {
  return (
    <svg viewBox="0 0 28 12" className="h-3 w-7" aria-hidden>
      <line x1="5" x2="22" y1="6" y2="6" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="5" cy="6" r="4" fill="currentColor" />
      <circle cx="22.5" cy="6" r="3.5" fill="var(--color-fog)" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-5 py-3">
        <Link href="/" className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <Mark />{SITE_NAME}
        </Link>
        <nav aria-label="Site" className="order-last w-full sm:order-none sm:w-auto">
          <Suspense fallback={<Links path={null} />}><NavLinks /></Suspense>
        </nav>
        <ButtonLink href={CHANNEL_URL} className="ml-auto">Get Telegram alerts</ButtonLink>
      </div>
    </header>
  );
}
