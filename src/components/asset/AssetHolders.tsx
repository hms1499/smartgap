import { getAssetHolders, type Holder, type Holders } from "@/lib/asset.ts";
import { pct } from "@/lib/format.ts";
import { Side } from "../ui/Value.tsx";

const platform = (p: string | null) => (p === "X" ? "X" : "Telegram");

function HolderTable({ rows, caption }: { rows: Holder[]; caption: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <caption className="sr-only">{caption}</caption>
        <thead><tr>
          <th scope="col">Trader</th><th scope="col">Side</th>
          <th scope="col" className="num">30-day win rate</th><th scope="col" className="num">30-day median return</th>
          <th scope="col" className="num hidden sm:table-cell">Scored calls</th>
        </tr></thead>
        <tbody>{rows.map((h) => (
          <tr key={h.traderId}>
            <td>
              {h.profileUrl ? <a href={h.profileUrl} className="link" rel="noopener">{h.name}</a> : h.name}
              {h.platform && <span className="text-muted"> on {platform(h.platform)}</span>}
            </td>
            <td><Side dir={h.direction} /></td>
            <td className="num">{h.winRate30d == null ? "n/a" : `${Math.round(h.winRate30d)}%`}</td>
            <td className="num">{pct(h.median30d, 1)}</td>
            <td className="num hidden sm:table-cell">{h.scored30d}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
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
      <h3 className="mt-6 font-semibold">Top traders</h3>
      <div className="mt-2">{top.length ? <HolderTable rows={top} caption="Top traders holding this asset" /> : <p className="text-muted">No top trader holds this asset right now.</p>}</div>
      {rest.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm text-muted hover:text-ink">Show the other {rest.length} traders</summary>
          <div className="mt-3"><HolderTable rows={rest} caption="Other traders holding this asset" /></div>
        </details>
      )}
    </>
  );
}
