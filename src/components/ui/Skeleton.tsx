/** Placeholder rows in the rhythm of a table, with the wait named for screen readers. */
export function Skeleton({ rows, label, className = "" }: { rows: number; label?: string; className?: string }) {
  return (
    <div role={label ? "status" : undefined} className={`motion-safe:animate-pulse ${className}`}>
      {label && <span className="sr-only">{label}</span>}
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-10 items-center border-t border-rule first:border-t-0"><div className="h-3 rounded-sm bg-shoal" style={{ width: `${72 - ((i * 17) % 40)}%` }} /></div>
      ))}
    </div>
  );
}
