import { MIN_SAMPLE } from "@/lib/outcomes.ts";

/** How close the record is to a sample worth reading: one cell per scored signal, up to the minimum. */
export function SampleMeter({ scored }: { scored: number }) {
  return (
    <div>
      <div aria-hidden className="flex gap-1">
        {Array.from({ length: MIN_SAMPLE }, (_, i) => <span key={i} className={`h-7 flex-1 rounded-[2px] ${i < scored ? "bg-contour" : "bg-shoal"}`} />)}
      </div>
      <p className="mt-2 text-sm">
        <b className="font-semibold">{scored} scored {scored === 1 ? "signal" : "signals"}</b>
        {scored < MIN_SAMPLE ? `, out of ${MIN_SAMPLE} needed before a hit rate means anything` : ""}
      </p>
    </div>
  );
}
