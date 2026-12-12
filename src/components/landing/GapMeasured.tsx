import type { BoardRow } from "@/lib/board.ts";
import type { Dir } from "@/lib/rules.ts";
import { describeGap } from "@/lib/signal.ts";
import { pct } from "@/lib/format.ts";
import { GapScaleLarge } from "../map/GapScale.tsx";
import { SideMark } from "../ui/Value.tsx";

const Crowd = ({ n, dir }: { n: number; dir: Dir }) => (
  <div>
    <div aria-hidden className="flex flex-wrap gap-1">{Array.from({ length: n }, (_, i) => <SideMark key={i} dir={dir} className="size-3.5" />)}</div>
    <p className="mt-2 text-sm">{n} {dir}</p>
  </div>
);

function Group({ name, longs, shorts, net }: { name: string; longs: number; shorts: number; net: number | null }) {
  return (
    <div className="grid gap-x-8 gap-y-3 border-t border-rule py-6 sm:grid-cols-[9rem_minmax(0,1fr)_minmax(0,2.4fr)]">
      <div><h3>{name}</h3><p className="text-sm text-muted">net {pct(net)}</p></div>
      <Crowd n={shorts} dir="short" />
      <Crowd n={longs} dir="long" />
    </div>
  );
}

/** The mechanism on one live asset: every holder drawn, each group netted, the distance between them. */
export function GapMeasured({ row }: { row: BoardRow }) {
  return (
    <section aria-labelledby="measured" className="mx-auto max-w-[84rem] px-5 pt-20 md:px-10 md:pt-28">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div>
          <h2 id="measured" className="text-[2rem] leading-[1.1] md:text-[2.5rem]">How the {row.symbol} gap is measured</h2>
          <p className="mt-5 leading-relaxed">
            Each trader counts once, whatever the size of their position. Longs minus shorts gives each group a net position between
            all short and all long. The gap is the distance between the two.
          </p>
          <p className="mt-4 leading-relaxed">
            Top traders are the best fifth by median 30-day return this year, among those with at least ten scored calls.
          </p>
        </div>
        <div className="min-w-0">
          <Group name="Top traders" longs={row.smartLongs} shorts={row.smartShorts} net={row.smartNet} />
          <Group name="Everyone else" longs={row.restLongs} shorts={row.restShorts} net={row.restNet} />
          <div className="border-t border-rule pt-6"><GapScaleLarge smart={row.smartNet} rest={row.restNet} /></div>
          <p className="mt-8 max-w-2xl text-2xl font-bold leading-tight tracking-[-0.02em] text-balance [font-stretch:108%]">{describeGap(row.symbol, row.gap ?? 0, row.restNet)}</p>
        </div>
      </div>
    </section>
  );
}
