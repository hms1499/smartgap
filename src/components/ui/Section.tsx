import type { ReactNode } from "react";

/** A titled page section. Sets the vertical rhythm: 56px between sections, 16px from heading to content. */
export function Section({ id, title, description, className = "", children }: {
  id: string; title: ReactNode; description?: ReactNode; className?: string; children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={`mt-14 ${className}`}>
      <h2 id={id} className="text-heading">{title}</h2>
      {description && <div className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{description}</div>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
