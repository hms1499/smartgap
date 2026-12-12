"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/site.ts";

const isActive = (path: string | null, href: string) => !!path?.startsWith(href) || (href === "/board" && !!path?.startsWith("/assets/"));

/** Section links with the current one marked. Asset pages count as part of the board. */
export function NavLinks() {
  return <Links path={usePathname()} />;
}

/** Server-safe fallback with nothing marked, for while the pathname is unknown during prerendering. */
export function Links({ path, rail = true }: { path: string | null; rail?: boolean }) {
  return (
    <ul className={`flex gap-1 text-sm ${rail ? "lg:flex-col" : ""}`}>
      {NAV.map(({ href, label }) => {
        const active = isActive(path, href);
        return (
          <li key={href}>
            <Link href={href} aria-current={active ? "page" : undefined}
              className={`block rounded-md px-3 py-2 font-medium transition-colors ${active ? "bg-ink text-paper" : "hover:bg-sand"}`}>
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
