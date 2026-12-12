// Centaur REST v2 client. Server-only: reads CENTAUR_API_KEY.
const BASE = "https://api.centaur.io/v2";

export type Asset = { id: number; name: string; symbol: string; slug: string; logoUrl: string | null; assetClass: string };

export class CentaurError extends Error {
  status: number;
  code: string;
  retryAfter: string | null;
  constructor(status: number, code: string, retryAfter: string | null) {
    super(`Centaur ${status} ${code}`);
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export async function centaur<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const key = process.env.CENTAUR_API_KEY;
  if (!key) throw new Error("CENTAUR_API_KEY is not set");
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { "x-api-key": key }, signal: AbortSignal.timeout(15_000), cache: "no-store" });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    throw new CentaurError(res.status, body?.error?.code ?? "UNKNOWN", res.headers.get("retry-after"));
  }
  return body.data as T;
}

/** Follow meta.nextCursor until exhausted. */
export async function pageAll<T>(path: string, params: Record<string, string | number> = {}): Promise<T[]> {
  const out: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await centaur<{ results: T[]; meta?: { nextCursor?: string | null } }>(path, { ...params, limit: 200, ...(cursor ? { cursor } : {}) });
    out.push(...page.results);
    cursor = page.meta?.nextCursor ?? undefined;
  } while (cursor);
  return out;
}

export type OpenPosition = { traderId: number; assetId: number; direction: "long" | "short"; openAt: string; currentPrice: number | null; quoteSymbol: string | null };
export const getOpenPositions = (params: Record<string, string | number> = {}) => pageAll<OpenPosition>("/positions/open", params);

type Perf = { medianReturnPercentage: number | null; winRatePercentage: number | null; positionsCount: number } | undefined;
type TraderStats = {
  traderId: number;
  source: { platform: string; displayName: string | null; handle: string | null; profileUrl: string | null } | null;
  summary: { timeBasedPerformances: { "30D"?: Perf } };
};
export type TraderInfo = {
  traderId: number; median30d: number | null; winRate30d: number | null; scored30d: number;
  name: string; platform: string | null; profileUrl: string | null;
};

/** 30D performance for the given traders, YTD sample (matches Centaur's leader definition). */
export async function getTraderPerf(traderIds: number[]) {
  const startTime = `${new Date().getUTCFullYear()}-01-01T00:00:00Z`;
  const out: TraderInfo[] = [];
  for (let i = 0; i < traderIds.length; i += 200) {
    const page = await centaur<{ results: TraderStats[] }>("/traders/stats", { traderIds: traderIds.slice(i, i + 200).join(","), startTime });
    for (const t of page.results) {
      const p = t.summary?.timeBasedPerformances?.["30D"];
      out.push({
        traderId: t.traderId, median30d: p?.medianReturnPercentage ?? null, winRate30d: p?.winRatePercentage ?? null, scored30d: p?.positionsCount ?? 0,
        name: t.source?.displayName ?? t.source?.handle ?? `Trader ${t.traderId}`, platform: t.source?.platform ?? null, profileUrl: t.source?.profileUrl ?? null,
      });
    }
  }
  return out;
}
