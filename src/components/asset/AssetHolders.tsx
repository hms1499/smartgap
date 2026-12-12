import { getAssetHolders, type Holder, type Holders } from "@/lib/asset.ts";
import { ago, pct } from "@/lib/format.ts";
import type { Dir } from "@/lib/rules.ts";
import { bySide } from "@/lib/signal.ts";
import { Side } from "../ui/Value.tsx";

const platform = (p: string | null) => (p === "X" ? "X" : "Telegram");

function HolderTable({ rows, caption }: { rows: Holder[]; caption: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead><tr>
          <th scope="col">{caption}</th><th scope="col">Side</th><th scope="col">Opened</th>
          <th scope="col" className="num hidden sm:table-cell">30-day win rate</th><th scope="col" className="num"><span className="sm:hidden">Median</span><span className="max-sm:hidden">30-day median return</span></th>
          <th scope="col" className="num hidden sm:table-cell">Scored calls</th>
        </tr></thead>
        <tbody>{rows.map((h) => (
          <tr key={h.traderId}>
            <td>
              {h.profileUrl ? <a href={h.profileUrl} className="link" rel="noopener">{h.name}</a> : h.name}
              {h.platform && <span className="text-muted max-sm:block max-sm:text-micro"> on {platform(h.platform)}</span>}
            </td>
            <td><Side dir={h.direction} /></td>
            <td className="whitespace-nowrap">{ago(h.days)}</td>
            <td className="num hidden sm:table-cell">{h.winRate30d == null ? "n/a" : `${Math.round(h.winRate30d)}%`}</td>
            <td className="num">{pct(h.median30d, 1)}</td>
            <td className="num hidden sm:table-cell">{h.scored30d}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

/** The top traders on each side by name, under the page title. The full table is further down, so a failure here stays silent. */
export async function WhoDisagrees({ id, first }: { id: number; first: Dir }) {
  const data = await getAssetHolders(id).catch(() => null);
  const sides = bySide(data?.holders.filter((h) => h.isTop) ?? [], first);
  if (!sides.length) return null;
  return (
    <dl className="max-w-3xl space-y-1.5">
      {sides.map(({ side, shown, more }) => (
        <div key={side} className="flex gap-3">
          <dt className="w-16 shrink-0"><span className="sr-only">Top traders </span><Side dir={side} /></dt>
          <dd className="min-w-0">
            {shown.map((h, i) => <span key={h.traderId}>{i > 0 && ", "}<b className="font-semibold">{h.name}</b> <span className="text-muted">({ago(h.days)})</span></span>)}
            {more > 0 && <> and <a href="#holders-title" className="link">{more} more</a></>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Live holders from Centaur, top traders first. Streams in after the rest of the page. */
export async function AssetHolders({ id }: { id: number }) {
  let data: Holders;
  try { data = await getAssetHolders(id); } catch { return <p className="text-muted">Centaur did not respond. Reload in a minute.</p>; }
  if (!data.rosterKnown) return <p className="text-muted">The top-trader list is being rebuilt. Check back after the next update.</p>;
  const top = data.holders.filter((h) => h.isTop), rest = data.holders.filter((h) => !h.isTop);
  return (
    <>
      <p className="text-sm text-muted">Live from Centaur: {top.length} top traders and {rest.length} others hold a position now.</p>
      <div className="mt-4">{top.length ? <HolderTable rows={top} caption="Top trader" /> : <p className="text-muted">No top trader holds this asset right now.</p>}</div>
      {rest.length > 0 && (
        <details className="mt-6">
          <summary className="text-sm font-medium hover:underline underline-offset-4">Show the other {rest.length} traders</summary>
          <div className="mt-3"><HolderTable rows={rest} caption="Other trader" /></div>
        </details>
      )}
    </>
  );
}
