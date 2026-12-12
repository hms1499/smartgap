import type { ReactNode } from "react";

/** A caveat the reader must not miss, such as a small sample. */
export function Notice({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`max-w-2xl rounded-md bg-shoal px-4 py-3 text-sm leading-relaxed ${className}`}>{children}</div>;
}
