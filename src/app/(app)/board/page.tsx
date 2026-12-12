import type { Metadata } from "next";
import { getBoard } from "@/lib/board.ts";
import { BoardWorkspace } from "@/components/board/BoardWorkspace.tsx";
import { RelativeTime } from "@/components/ui/RelativeTime.tsx";

export const metadata: Metadata = { title: "Board" };

export default async function BoardPage() {
  const { takenAt, rows, smartCount } = await getBoard();

  if (!takenAt) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-title">The first snapshot has not run yet.</h1>
        <p className="mt-3 leading-relaxed text-muted">Positions are collected every 15 minutes. The board fills in after the next run.</p>
      </div>
    );
  }

  const open = rows.filter((r) => r.openEvent);
  const widest = open[0];
  return (
    <>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <h1 className="max-w-3xl text-title">
          {widest
            ? `${open.length} ${open.length === 1 ? "signal" : "signals"} open, widest on ${widest.symbol}`
            : "No signal is open right now"}
        </h1>
        <p className="text-sm text-muted">Updated <RelativeTime iso={takenAt} />{smartCount != null && `, ${smartCount} top traders`}</p>
      </header>
      <BoardWorkspace rows={rows} />
    </>
  );
}
