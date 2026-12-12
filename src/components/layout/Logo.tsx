import Link from "next/link";
import { SITE_NAME } from "@/lib/site.ts";

/** The mark is the depth map in miniature: the strip of agreement, and one asset away from it. */
export function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 text-[1.375rem] font-extrabold tracking-[-0.03em] [font-stretch:116%]">
      <svg viewBox="0 0 32 32" className="size-6.5 shrink-0" aria-hidden>
        <clipPath id="logo-clip"><rect width="32" height="32" rx="7" /></clipPath>
        <g clipPath="url(#logo-clip)">
          <rect width="32" height="32" fill="var(--color-contour)" />
          <path d="M-2 22 22-2H36L-2 36z" fill="var(--color-sand)" />
          <circle cx="23" cy="23" r="4.75" fill="var(--color-paper)" />
        </g>
      </svg>
      {SITE_NAME}
    </Link>
  );
}
