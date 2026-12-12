import { getBoard } from "@/lib/board.ts";
import { GAP_OPEN } from "@/lib/rules.ts";
import { BoardHero } from "@/components/board/BoardHero.tsx";
import { BoardTable } from "@/components/board/BoardTable.tsx";
import { DotKey } from "@/components/charts/Dumbbell.tsx";
import { Section } from "@/components/ui/Section.tsx";

export default async function Home() {
  const { takenAt, rows, smartCount } = await getBoard();
  const shown = rows.filter((r) => r.confidence !== "low");
  const thin = rows.filter((r) => r.confidence === "low");
  const hero = shown.find((r) => r.confidence === "high" && r.gap != null) ?? shown[0];

  if (!takenAt) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-title font-semibold text-balance">The first snapshot has not run yet.</h1>
        <p className="mt-4 text-muted leading-relaxed">Positions are collected every 15 minutes. The board fills in after the next run.</p>
      </div>
    );
  }

  return (
    <>
      {hero && <BoardHero row={hero} takenAt={takenAt} smartCount={smartCount} />}

      <Section
        id="board-title"
        title="Every asset with enough top traders in it"
        description={
          <>
            <p>
              <DotKey kind="top" /> top traders, <DotKey kind="rest" /> everyone else. Gap is top traders&apos; net position minus
              everyone else&apos;s. A signal opens past {GAP_OPEN} points and is marked with a bar beside the asset.
            </p>
            {shown.some((r) => r.marketClosed) && <p className="mt-1">Funding on stock and commodity markets is greyed out while the US market is closed: it does not reflect real demand then.</p>}
          </>
        }
      >
        {shown.length
          ? <BoardTable rows={shown} caption="Assets with at least three top traders holding" />
          : <p className="text-muted">No asset has three or more top traders holding yet.</p>}

        {thin.length > 0 && (
          <details className="mt-10">
            <summary className="cursor-pointer text-sm text-muted hover:text-ink">Show {thin.length} assets with fewer than three top traders</summary>
            <div className="mt-4 opacity-70"><BoardTable rows={thin} caption="Assets with thin samples" /></div>
          </details>
        )}
      </Section>
    </>
  );
}
