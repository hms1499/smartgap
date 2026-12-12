import Link from "next/link";
import type { ReactNode } from "react";

const VARIANT = {
  primary: "bg-ink text-paper hover:bg-contour",
  secondary: "border border-ink/40 text-ink hover:border-ink hover:bg-ink/5",
  signal: "bg-signal text-paper hover:bg-[#8f0f66]",
};
const SIZE = { md: "h-10 px-4 text-sm", lg: "h-12 px-4 text-sm sm:px-6 sm:text-base" };

export const buttonClass = (variant: keyof typeof VARIANT = "primary", size: keyof typeof SIZE = "md") =>
  `inline-flex items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors ${VARIANT[variant]} ${SIZE[size]}`;

/** A link styled as a button. External URLs get a plain anchor. */
export function ButtonLink({ href, variant, size, className = "", children }: {
  href: string; variant?: keyof typeof VARIANT; size?: keyof typeof SIZE; className?: string; children: ReactNode;
}) {
  const cls = `${buttonClass(variant, size)} ${className}`;
  return href.startsWith("/") ? <Link href={href} className={cls}>{children}</Link> : <a href={href} className={cls}>{children}</a>;
}
