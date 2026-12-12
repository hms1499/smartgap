import { getAssetPosts } from "@/lib/asset.ts";
import { utc } from "@/lib/format.ts";
import { Side } from "../ui/Value.tsx";

/** Latest calls as links only: post text is never stored or shown. */
export async function AssetPosts({ id }: { id: number }) {
  let posts;
  try { posts = await getAssetPosts(id); } catch { return <p className="text-muted">Centaur did not respond. Reload in a minute.</p>; }
  if (!posts.length) return <p className="text-muted">No calls on this asset in the last 7 days.</p>;
  return (
    <ul className="divide-y divide-rule border-y border-rule text-sm">
      {posts.map((p) => (
        <li key={p.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5">
          <span className="font-medium">{p.trader}</span>
          {p.directions.map((d) => <Side key={d} dir={d} />)}
          <span className="text-muted">{utc(p.writtenAt)}</span>
          {p.url && <a href={p.url} className="link ml-auto" rel="noopener">Open on {p.platform === "X" ? "X" : "Telegram"}</a>}
        </li>
      ))}
    </ul>
  );
}
