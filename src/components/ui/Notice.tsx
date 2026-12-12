import type { ReactNode } from "react";

/** A short caveat the reader must not miss, such as a small sample. */
export function Notice({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`max-w-2xl rounded-md border border-rule bg-panel px-4 py-3 text-sm leading-relaxed ${className}`}>{children}</p>;
}
