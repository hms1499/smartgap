"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/site.ts";

const isActive = (path: string | null, href: string) => (href === "/" ? path === "/" || !!path?.startsWith("/assets/") : !!path?.startsWith(href));

/** Section links with the current one marked. Asset pages count as part of the board. */
export function NavLinks() {
  return <Links path={usePathname()} />;
}

/** Server-safe fallback with nothing marked, for while the pathname is unknown during prerendering. */
export function Links({ path }: { path: string | null }) {
  return (
    <ul className="flex items-center gap-x-5 text-sm">
      {NAV.map(({ href, label }) => {
        const active = isActive(path, href);
        return (
          <li key={href}>
            <Link href={href} aria-current={active ? "page" : undefined}
              className={`py-2 underline-offset-[6px] decoration-2 ${active ? "font-medium underline decoration-ink" : "text-muted hover:text-ink"}`}>
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
