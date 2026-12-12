import Link from "next/link";
import type { ReactNode } from "react";

const VARIANT = {
  primary: "bg-ink text-fog hover:bg-ink/85",
  secondary: "border border-ink/25 text-ink hover:border-ink",
};

/** A link styled as a button. External URLs get a plain anchor. */
export function ButtonLink({ href, variant = "primary", className = "", children }: {
  href: string; variant?: keyof typeof VARIANT; className?: string; children: ReactNode;
}) {
  const cls = `inline-flex h-9 items-center rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors ${VARIANT[variant]} ${className}`;
  return href.startsWith("/") ? <Link href={href} className={cls}>{children}</Link> : <a href={href} className={cls}>{children}</a>;
}
