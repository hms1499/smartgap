// Hyperliquid public info API: no key needed.
export type HlCtx = { coin: string; funding: number; openInterest: number; markPx: number; premium: number | null; dayNtlVlm: number };

// "" = main crypto perps; "xyz" = HIP-3 equities/commodities (coins come prefixed "xyz:")
const DEXES = ["", "xyz"];

export async function getHlContexts(): Promise<HlCtx[]> {
  return (await Promise.all(DEXES.map(getDex))).flat();
}

async function getDex(dex: string): Promise<HlCtx[]> {
  const res = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs", ...(dex ? { dex } : {}) }),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Hyperliquid ${dex || "main"} ${res.status}`);
  const [meta, ctxs] = (await res.json()) as [{ universe: { name: string; isDelisted?: boolean }[] }, Record<string, string | null>[]];
  // universe[i] pairs with ctxs[i] by position
  return meta.universe.flatMap((u, i) => {
    const c = ctxs[i];
    if (!c || u.isDelisted || c.markPx == null) return [];
    return [{
      coin: u.name,
      funding: Number(c.funding),
      openInterest: Number(c.openInterest),
      markPx: Number(c.markPx),
      premium: c.premium == null ? null : Number(c.premium),
      dayNtlVlm: Number(c.dayNtlVlm),
    }];
  });
}
