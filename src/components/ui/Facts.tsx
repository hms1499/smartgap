import type { ReactNode } from "react";

/** Label and value rows: label left, value right. */
export function Facts({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className="text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-6 border-t border-rule py-2">
          <dt className="text-muted">{label}</dt>
          <dd className="text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
