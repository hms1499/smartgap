/** Gap over the last 24h. Zero line drawn; nulls break the line. */
export function Sparkline({ values }: { values: (number | null)[] }) {
  const pts = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v != null);
  if (pts.length < 2) return <span className="text-muted text-sm">collecting</span>;
  const max = Math.max(10, ...pts.map((p) => Math.abs(p.v)));
  const y = (v: number) => 8 - (v / max) * 7;
  const x = (i: number) => (i / (values.length - 1)) * 60;
  return (
    <svg viewBox="0 0 60 16" className="w-16 h-4" aria-hidden>
      <line x1={0} x2={60} y1={8} y2={8} stroke="var(--color-rule)" strokeWidth={1} />
      <polyline points={pts.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")} fill="none" stroke="var(--color-ink)" strokeWidth={1.25} />
    </svg>
  );
}
