import { GAP_OPEN } from "@/lib/rules.ts";

const W = 84, MID = 13, SPAN = 100; // points shown either side of zero; wider gaps are clipped to the edge
const y = (gap: number) => MID - (Math.max(-SPAN, Math.min(SPAN, gap)) / SPAN) * 12;

/** Gap over the last 24 hours. Every row shares one scale and one clock, so hours not yet collected stay empty. */
export function Sparkline({ points }: { points: [hoursAgo: number, gap: number][] }) {
  if (points.length < 2) return <span className="text-muted">collecting</span>;
  return (
    <svg viewBox={`0 0 ${W} 26`} className="h-6.5 w-21" aria-hidden>
      <line x2={W} y1={MID} y2={MID} stroke="var(--color-rule)" />
      {[GAP_OPEN, -GAP_OPEN].map((g) => <line key={g} x2={W} y1={y(g)} y2={y(g)} stroke="var(--color-shelf)" strokeDasharray="2 3" />)}
      <polyline points={points.map(([h, g]) => `${(W * (1 - h / 24)).toFixed(1)},${y(g).toFixed(1)}`).join(" ")} fill="none" stroke="var(--color-ink)" strokeWidth={1.75} strokeLinecap="round" />
    </svg>
  );
}
