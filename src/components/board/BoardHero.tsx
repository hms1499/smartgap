import type { BoardRow } from "@/lib/board.ts";
import { describeGap } from "@/lib/signal.ts";
import { GapRuler } from "../charts/Dumbbell.tsx";
import { RelativeTime } from "../ui/RelativeTime.tsx";

/** The widest high-confidence gap, told as one sentence and measured on the ruler. */
export function BoardHero({ row, takenAt, smartCount }: { row: BoardRow; takenAt: string; smartCount: number | null }) {
  return (
    <section aria-labelledby="hero-title">
      <h1 id="hero-title" className="max-w-4xl text-title font-semibold text-balance md:text-display">
        {describeGap(row.symbol, row.gap ?? 0, row.restNet)}
      </h1>
      <div className="mt-10">
        <GapRuler smart={row.smartNet} rest={row.restNet} gap={row.gap} dir={row.dir} />
      </div>
      <p className="mt-6 max-w-2xl leading-relaxed">
        {row.smartLongs} top traders long and {row.smartShorts} short; {row.restLongs} long and {row.restShorts} short among everyone else.{" "}
        {row.fundingApr != null && !row.marketClosed && (
          <>On Hyperliquid, {row.fundingApr >= 0 ? "longs" : "shorts"} pay {Math.abs(Math.round(row.fundingApr))}% a year in funding{row.contrarian ? ", and the gap points the other way." : "."}</>
        )}
      </p>
      <p className="mt-3 text-sm text-muted">
        Updated <RelativeTime iso={takenAt} />{smartCount != null && <> from {smartCount} top traders</>}. Refreshed every 15 minutes.
      </p>
    </section>
  );
}
