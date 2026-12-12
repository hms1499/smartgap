# SPEC: smartgap (MVP)

> Top social traders vs everyone else vs the on-chain perp market.
> Entry for the Centaur Builder Challenge. Submission deadline **2026-12-16 23:59 UTC**.
> Status: v2 (2026-12-12). The core signal was redesigned after probing real data; see §13.

---

## 1. Product

**smartgap tells you when the traders with the best track records are positioned differently from everyone else, and whether the perp market is crowded on the same side.** It is a positioning tool, not a signal service: it shows where proven traders stand relative to the crowd and leaves the trade to the user.

**User:** a discretionary perp trader on Hyperliquid who follows callers on X and Telegram but cannot track ~300 of them, score their records, and compare them with funding. Roughly half of the assets with enough top traders are US stocks (NVDA, MU, GOOGL…), which Hyperliquid lists through HIP-3, so the product is cross-asset rather than crypto-only.

**Problem:** most public callers agree with each other, so consensus carries little information. The useful signal is where traders with proven records break from the crowd, and nobody can watch that by hand.

**Primary use case (decided 2026-12-12): "Tell me when top traders break from the crowd."** Push first: Telegram alerts when a divergence opens or flips, each one a sentence that can also be posted on X. The board at `/board` is the browse view of the same signal; the asset page exists so an alert's recipient can verify it.

Supporting use cases:
- *Pre-trade check:* "I'm about to long BTC. Are top traders with me, and is funding crowded?" → asset page.
- *Crowding risk:* the crowd is long, funding is high, and top traders are pulling back → "leans long" on funding, and alerts.

**Core hypothesis:** a large gap predicts relative returns. This is unproven, which makes the track record (§3.5, §7.2) the product's evidence rather than a side feature.

The product answers three questions:

1. **Where do top traders and the crowd disagree?** A divergence board, with a confidence level for each row.
2. **Which side is the on-chain perp market on?** Funding and OI from Hyperliquid.
3. **Were past divergence signals right?** A track record the system records itself.

Centaur only returns current state. The product's own value is **memory** (history and track record) and the **on-chain view**.

### Non-goals for the MVP
- No automated order entry, no copy trading, no wallet connection.
- No login or accounts. A Telegram chat_id is the only identity.
- No backtest reconstructed from `/v2/events`. Deferred until after the MVP.
- No payments. No localisation (UI is English only).
- No Centaur webhook and no `/check` command (cut 2026-12-12, §10).
- No mobile app.

---

## 2. Users and user stories

| ID | As a… | I want to… | So that… |
|---|---|---|---|
| US1 | trader | see the assets with the largest top-trader/crowd gap, with head counts on each side | I can tell which signals are worth a look and which are noise |
| US2 | trader | see how an asset's gap changes over time, overlaid on price | I know whether the divergence is widening or narrowing |
| US3 | perp trader | see Hyperliquid funding and OI next to top-trader positioning | I can spot contrarian setups (e.g. top traders long while funding is negative) |
| US4 | trader | see who the top traders are, their track record, and the original posts | I can verify before I trust a signal |
| US5 | trader | get a Telegram alert when a new divergence opens or a gap flips | I don't have to watch the dashboard |
| US6 | sceptic | see the hit rate and 1D/7D returns of past signals | I know whether the system can be trusted |

---

## 3. Business rules

Every threshold is a constant in `src/lib/signal.ts` or `src/lib/rules.ts`. There is no configuration UI.

> **Why compute the signal ourselves?** On 2026-12-12, `/v2/signals/smart-money` returned only 9 assets, all US stocks, with a largest |gap| of 3.15 percentage points. Its denominator includes traders with no position, and the median number of "smart" traders actually holding was 1. It cannot carry the product (§13).

### 3.1 Top traders vs the rest (`smartRoster`)
- Fetch 30D performance (sampled year to date) for every trader with an open position, via `/v2/traders/stats`.
- **Top traders ("smart")** are the top `SMART_TOP_PCT` = 20% of traders with at least `SMART_MIN_SCORED` = 10 scored 30D positions, ranked by 30D median return. There were 46 on 2026-12-12.
- **Rest** is every other trader with an open position.

### 3.2 Positioning per asset (`aggregate`)
- Each trader gets one vote per asset: the net direction of their open positions. Hedged traders (net = 0) are skipped.
- Only assets with at least `MIN_HOLDERS_STORE` = 5 distinct holders are stored. There were 80 on 2026-12-12.
- `net% = (longs − shorts) / (longs + shorts) × 100`, counting holders only.
- `sides` (tested) keeps the newest position on each trader's net side: its age is shown next to the trader (§8, §9). On 2026-12-12 the median top-trader position was 61 days old and only one had been opened in the previous 24 hours, so gaps move slowly.
- **`gap = smart net% − rest net%`**, ranging over [−200, 200]. `null` if either side has no holders.
- **Signal direction = sign of the gap.** Positive means top traders are more bullish than the crowd (long); negative means more bearish (short). Example, BTC on 2026-12-12: top traders 13L/8S (+24%), rest 74L/17S (+63%), gap −38.8. In the UI a signal's direction always reads "more long" or "more short": it is relative, and the top traders here are still net long.

### 3.3 Confidence
`n = min(smart holders, rest holders)`. In practice the smart side is always the binding constraint.

| Level | Condition | Display |
|---|---|---|
| `high` | n ≥ 5 | shown normally (11 assets on 2026-12-12) |
| `medium` | 3 ≤ n < 5 | shown with a label (27 assets at n ≥ 3) |
| `low` | n < 3 | dimmed, never alerts |

### 3.4 Divergence events (drive alerts and the track record)
- **Open** when |gap| ≥ `GAP_OPEN` (40), confidence ≥ `medium`, in the same direction for **2 consecutive snapshots**. 5 assets qualified on 2026-12-12.
- **Close** when |gap| < `GAP_CLOSE` (25), or when the asset is absent for 3 consecutive snapshots.
- **Flip** (the gap changes sign): close the old event and, if the new direction qualifies, open a new one immediately. A flip always alerts.
- At most one open event per asset (enforced by a unique partial index).

### 3.5 Outcomes
- `entry_price`: the HL price `markPx × hl_px_mult` if the asset maps to Hyperliquid, otherwise Centaur's price (USD/USDT/USDC quotes only). Stored with `entry_price_source`.
- **The exit price must come from the same source as `entry_price_source`.** Centaur's SP500 price (708) and HL `xyz:SP500` (7088) differ by 10x.
- `ret_1d` and `ret_7d` use the snapshot closest to `opened_at + 1d` / `+7d`, within ±30 minutes. With no snapshot in that window the value is `null`, never 0.
- **Returns are relative** (`signalReturn`, tested), because the hypothesis is: the asset's move minus its benchmark's move between the same two snapshots, from the same source, signed by the signal's direction. `benchmarkSlug`: crypto against `crypto-btc`, equities against `equities-sp500`; BTC, SP500 and every other class use their own move. With no benchmark price the return is `null`, never the raw move.
- **A price that has not moved at all is not scored.** It means a closed market froze the quote (SOXX on 2026-12-12 stood at 134.35 for 10 hours), not that the signal was wrong.
- **Signals open at launch are not counted** (`openedAtLaunch`: within 30 minutes of the first snapshot). Their gap is older than the record. They stay in the log, marked. All four signals of 2026-12-12 03:04 UTC are in this group.
- The track record page always shows the sample size N, and says "not enough data yet" when N < 20.

### 3.6 Hyperliquid layer
- Crypto comes from the main dex. Stocks, indices and commodities come from the HIP-3 dex `xyz` (`xyz:NVDA`, `xyz:SP500`, `xyz:GOLD`…).
- The UI shows funding annualised: `funding × 24 × 365`.
- **Neutral is not zero.** In a balanced market longs pay an interest component of 0.01% per 8 hours: 10.95% APR on the main dex, and half that (5.475%) on `xyz`, whose funding multiplier is 0.5 (checked 2026-12-12: 93 of 179 main-dex and 57 of 132 `xyz` markets sat exactly there). `fundingSide` (tested) reads funding as leaning short below 0, leaning long above twice the venue's default, and neutral in between.
- `contrarian` applies when the signal goes against the side funding leans to; it is null when funding is neutral. Computed on read from stored funding. Display only.
- **Caveat:** funding on HIP-3 stock perps is distorted while the US market is closed (weekends, after hours). On 2026-12-12, a Saturday, NVDA funding was −54% APR. The UI labels `xyz` markets "market closed" at those times (`marketClosed`, tested); main-dex coins such as PAXG never close.
- `oi_change_24h` is only available after the system has run for 24 hours.

---

## 4. Data sources

### 4.1 Centaur (`https://api.centaur.io/v2`, header `x-api-key`)
| Endpoint | Used for | Frequency |
|---|---|---|
| `GET /positions/open` (cursor pagination, 200 per page, about 9 pages) | core positioning | every snapshot |
| `GET /traders/stats?traderIds=…&startTime=<Jan 1>` (≤200 ids per call, about 2 calls) | top-trader roster | every snapshot |
| `GET /assets` (paginated, 1,745 assets) | HL mapping | daily |
| `GET /feed?assetIds=…&kinds=trade` | original posts on the asset page | on page view, cached 2 min |

Request budget: about 11 requests per snapshot × 4 snapshots per hour ≈ 44 requests per hour, against a limit of 1,000.

### 4.2 Hyperliquid (`POST https://api.hyperliquid.xyz/info`, no key)
- `{"type":"metaAndAssetCtxs"}` for the main dex and `{"type":"metaAndAssetCtxs","dex":"xyz"}` for HIP-3. `universe[i]` pairs with `ctxs[i]` by position. Delisted markets are skipped.
- Only markets that map to an asset in the snapshot are stored (about 60 rows per snapshot).

### 4.3 Centaur ↔ Hyperliquid mapping (`mapHlCoin`, tested)
- Crypto: `SYMBOL` on the main dex, falling back to `kSYMBOL` with `hl_px_mult = 1/1000` (`k*` markets are priced per 1,000 units).
- Non-crypto: `xyz:SYMBOL`, with overrides where the name or the dex differs: `XAU→xyz:GOLD`, `XAG→xyz:SILVER`, `PAXG→PAXG` (a commodity to Centaur, a main-dex coin to Hyperliquid).
- No cross-class matches: a stock named "SOL" does not map to SOL the coin.
- 296 of 1,745 assets mapped on 2026-12-12. Unmapped assets show "not on Hyperliquid"; they are never hidden.

---

## 5. Architecture

```
                    ┌─────────────── Vercel ────────────────┐
Schedule (15m) ──▶  │ /api/jobs/snapshot                     │──▶ Centaur API
Schedule (1h) ───▶  │ /api/jobs/outcomes                     │──▶ Hyperliquid info
Schedule (1d) ───▶  │ /api/jobs/assets                       │
Schedule (1d) ───▶  │ /api/jobs/digest                       │──▶ Telegram channel
                    │ (snapshot posts alerts after commit)   │──▶ Telegram channel
Browser ────────▶   │ Next.js pages (RSC, read from DB)      │
                    └───────────────┬────────────────────────┘
                                    ▼
                             Postgres (Neon)
```

- **Stack:** Next.js (App Router, TypeScript), Postgres on Neon (provisioned through the Vercel Marketplace), the `postgres` driver with plain SQL, no ORM. Charts are hand-built HTML/SVG with no chart dependency. UI libraries: `cmdk` (asset search) and `lucide-react` (icons). Telegram is called directly through the Bot API with `fetch`, no SDK.
- **Scheduler:** Vercel Schedules with private function targets (`schedule/v1beta` trigger in `vercel.json`), so job routes have no public URL and need no secret. The Hobby plan allows at most one run every 15 minutes, with up to 15 minutes of jitter. Pro allows every minute.
- **CLI:** requires Vercel CLI ≥ 69 (`npx vercel@latest`). Version 63 rejects `schedules` written as an object.
- **One snapshot path:** the schedule and the CLI both call `takeSnapshot()`. Duplicate scheduled runs are harmless: a snapshot within the last 60 seconds makes the call a no-op.

---

## 6. Data model

The single source of truth is `db/schema.sql` (idempotent, applied with `npm run db:migrate`). Tables:
- `assets`: Centaur's asset catalogue with `hl_coin` and `hl_px_mult`.
- `snapshots`: one row per run. A `params` jsonb column stores the signal parameters and top-trader count, so methodology changes can be detected.
- `pos_rows`: self-computed positioning per asset: `smart_longs`, `smart_shorts`, `rest_longs`, `rest_shorts`, `gap`, `price`.
- `hl_rows`: funding, OI, mark and premium for mapped markets.
- `divergence_events`: a unique partial index guarantees at most one open event per asset. `flipped_from` links a flip to the event it replaced; `alerted_at` records the Telegram post.
- `webhook_receipts`: one row per thing that must happen once. Today that is the daily digest (`digest:<UTC date>`); the name dates from the cut webhook (§10).

**Retention:** 30 days (the `assets` job prunes older rows), except the first snapshot, which dates the start of tracking, and the snapshots an event opened on, which are kept with the event. Estimate: about 80 `pos_rows` and 60 `hl_rows` per snapshot, 96 snapshots a day, roughly 400k rows after 30 days. The text of X/Telegram posts is never stored (X terms); only links.

---

## 7. Jobs

Jobs are `POST` routes wrapped in `handleSchedule` (`@vercel/schedules`). Run one by hand with `npx vercel@latest schedules invoke <name>`, or locally with `npm run snapshot [-- --assets]`.

### 7.1 `snapshot` (every 15 minutes)
1. Run two branches in parallel (`Promise.allSettled`): (a) Centaur: open positions, then trader stats, then `smartRoster` and `aggregate`; (b) Hyperliquid, both dexes. 15-second timeout per request.
2. In a transaction: take an advisory lock; skip if a snapshot exists within the last 60 seconds (except manual runs).
3. Write `snapshots` with `centaur_ok` and `hl_ok` flags. If one branch fails, the other is still written.
4. Write `pos_rows` and `hl_rows` (mapped markets only).
5. Run `detectEvents` (§3.4) over the last 3 snapshots, then open, close, or update the peak of events.
6. Send Telegram alerts for open, unposted events that qualify (§9).

Centaur errors (429, 5xx, 401/403) are recorded in `snapshots.error` and not retried within the run. The next run is 15 minutes later.

### 7.2 `outcomes` (hourly at :07)
- For each horizon (`ret_1d`, `ret_7d`): select events whose `opened_at + horizon + 30m` has passed, and give up 3 days after the target (no snapshot will appear later). Leaving the value `null` past that point means "missing", not "pending".
- Exit price: the priced snapshot closest to the target within ±30 minutes (`closestQuote`, tested), **from the entry's source only** (HL mark × `hl_px_mult`, or Centaur price). The benchmark's prices come from the opening snapshot and that same exit snapshot; a snapshot without one counts as unpriced.
- So exit prices exist even if an asset drops below `MIN_HOLDERS_STORE`, every snapshot also stores HL rows for assets with an event in the last 8 days, and for the benchmarks.
- Run by hand with `npm run snapshot -- --outcomes`. Verified 2026-12-12 against real snapshots in a rolled-back transaction (HL and Centaur sources).

### 7.3 `assets` (daily at 00:00 UTC)
- Page through `/v2/assets` (all asset classes), upsert, re-run `mapHlCoin`.
- Delete snapshots older than 30 days (cascades to `pos_rows` and `hl_rows`), except the first one and those referenced by `divergence_events.opened_snapshot_id`.

### 7.4 `digest` (daily at 13:00 UTC, before the US open)
- Posts the three widest high-confidence gaps of at least `AGREE` (10) points (`formatDigest`, tested) with head counts and a link to the board.
- At most once per UTC day, because a schedule can deliver a run twice: the day is claimed in `webhook_receipts` first, and released if sending fails.
- Skipped when the latest good snapshot is over 2 hours old or no gap qualifies.

---

## 8. Web pages

Redesigned 2026-12-12 as a depth chart (`DESIGN.md`). Product pages share the `(app)` layout: a rail with the asset search, navigation, the open signals and "Get Telegram alerts" (a two-row header below 1024px), and a footer with data sources and *"Not financial advice. Returns exclude fees and slippage."* The landing page has its own header.

### `/` Landing (first-time visitors)
- Headline, "Open the board" and "Get Telegram alerts".
- How one gap is measured, on the widest high-confidence gap: every holder drawn, each group's net, the distance between them. It comes before the map, so a first-time visitor knows what a gap is.
- The live depth map of every asset with at least medium confidence, under its own heading. The open signal with the most holders also says what its position means, in words from `leaning` (tested), e.g. "Everyone else is mostly long, top traders are split".
- An example Telegram message built by `formatAlert` from that asset's current numbers, labelled as an example.
- The unproven hypothesis stated as such, with the scored-signal count against the minimum of 20 and the five latest signals.

### Link previews
- `opengraph-image` routes draw a 1200x630 card from the latest snapshot (`src/components/share/cards.tsx`). `/assets/[slug]` gets the gap as a sentence, both groups on the scale, the number of holders and the snapshot time; every other page shares the headline over the live map. Cached for 15 minutes, so a post on X keeps the numbers of the moment it was shared, with their date.

### `/board` Divergence board (US1, US3)
- Headline: how many signals are open and what the one with the most holders means in words (`mostHeldSignal`, tested; the widest gap is often a handful of traders), with "Updated X min ago" (from `snapshots.taken_at`). Older than 35 minutes (15-minute cadence plus up to 15 minutes of jitter) adds "data may be stale".
- **Depth map** (`src/lib/map.ts`, tested): everyone else's net position across, top traders' up, so the diagonal is agreement (labelled "They agree") and distance from it is the gap. Depth steps at 10, 25 (`GAP_CLOSE`) and 40 (`GAP_OPEN`) points. Assets on the same point share a mark. Labels that do not fit show on hover. Low-confidence assets are never plotted.
- **Table**, introduced by one sentence on how to read a row: asset, class and number of holders, net positions on one scale, gap with its meaning in words (`gapWords`, tested; "they agree" under 10 points), head counts for both groups, confidence (wide screens), annualised funding with "leans long", "leans short", "neutral" or "market closed", and the 24h gap sparkline. Pointing at an asset in the map or the table isolates it in both.
- Filters and sorting (`src/lib/boardView.ts`, tested): asset class, Hyperliquid-listed only, include low confidence (off by default); every column sorts except the two charts, by |gap| descending at first. Missing values sort last.
- **Asset search** (every product page): ⌘K, Ctrl K or `/`, by symbol or name, over the assets in the latest snapshot.

### `/assets/[slug]` Asset detail (US2, US3, US4)
Built 2026-12-12; moved from `/asset/[id]` to readable slugs the same day. `[slug]` is the Centaur asset slug (`crypto-btc`, `equities-nvda`), unique across all 1,745 assets. The board's symbols, the track record and every Telegram alert link here. The old `/asset/[id]` URLs were never posted anywhere and now return 404.
- Header: the `describeGap` sentence ("Top traders and everyone else agree on META" under 10 points, as on the board), "Signal open" when an event is open, then the top traders on each side by name with the age of their position (`WhoDisagrees`: the gap's side first, up to three a side, live from Centaur), then both groups on the large gap scale (`GapScaleLarge`).
- Positioning card (top traders, everyone else, gap) and Hyperliquid card (link to the market, annualised funding with the market-closed caveat, OI in dollars with the 24h change in contracts once 24h of history exists, mark price).
- "Last 7 days": price (Hyperliquid mark, or Centaur price when unlisted) above the gap drawn over its depth steps, one point per snapshot. Pointer, touch or arrow keys read any snapshot; opened signals are marked on both charts. The 24h/7d/all range picker was cut.
- Signals on this asset: opened, direction ("more long", "more short"), gap at open and peak, status with close reason, 1-day and 7-day returns ("pending" before the horizon, "not scored" after it), with the benchmark named.
- Who holds it: **live** from Centaur (`/v2/positions/open?assetIds=` + `/v2/traders/stats`), each trader marked against the latest snapshot's top-trader roster (`snapshots.params.smartIds`). Columns: trader with a link to their X/Telegram profile, side, when they opened it ("2 days ago"), 30-day win rate, 30-day median return, scored calls. Others are collapsed.
- Latest calls: the 10 newest trade posts from `/v2/feed`: trader, side, time, and a link to the original post. Post text is never stored or shown.
- Rendering: the shell is prerendered; the asset streams inside `<Suspense>` (params are runtime data under `cacheComponents`), and the Centaur-backed sections stream separately with their own fallbacks and a "Centaur did not respond" message on failure. All data functions are `'use cache'` + `cacheLife("minutes")`.
- Unknown slugs render the not-found UI with `noindex`; the status stays 200 because the shell has already streamed (a known streaming limitation).

### `/track-record` (US6)
Built 2026-12-12.
- Headline: "Signals were right X of N times one day after opening", or, before any 1-day result, the date the first one arrives.
- Method paragraph: recorded at open with that moment's price, compared with its market at 1 and 7 days, right when the asset beat its market after "more long" or lagged it after "more short", nothing removed afterwards. When signals were already open at launch, a note says how many and why they are not counted; the headline, the meter and the groups leave them out.
- A meter of scored signals against the minimum of 20 (`MIN_SAMPLE`), with "treat any rate until then as noise". Until the first result, the group table shows counts only.
- By group (`summarize`, tested): all, high confidence, medium confidence, posted to Telegram at open (a later post is left out, since its return began before it), against the perp market at open (`contrarian`), with it; neutral funding is in neither. Each shows signals, and for 1 and 7 days: scored N, % right, median return. Null returns are excluded, never counted as 0; a flat return is not a hit.
- Every signal: asset (links to its page), direction, opened (with "already open, not counted" for launch signals), gap at open and peak, confidence (and whether posted at open), status, 1-day and 7-day returns ("pending" / "not scored"). Phones drop the 7-day column.

### `/about`
Built 2026-12-12.
- Methodology (§3 in plain language, thresholds read from the code), the depth scale, data sources, limitations (unproven hypothesis, small samples, self-reported positions rather than wallets), disclaimer, link to the Telegram channel.

---

## 9. Telegram channel

**Decision (2026-12-12): one public channel, not a per-user bot.** Joining a channel is one tap, its subscriber count is public evidence of reach, and it needs no user state. Per-user watchlists and commands (`/watch`, `/conf`…) are out of scope for the MVP.

- **Only `high`-confidence events are posted**, judged on the latest snapshot with |gap| ≥ `GAP_OPEN` (`alertKind`, tested): `new` and `flipped` within 2 hours of opening, and `firmed` ("Now high confidence") whenever an event that opened at `medium` reaches `high`. One post per event. `medium` events still show on the web and count in the track record, and `confidence` always keeps its value at open.
- **The daily digest** (§7.4) keeps the channel useful between alerts, which are rare because positions are old.
- **Names:** an alert lists up to three top traders per side, best record first, with the age of their position. They come from the snapshot in memory and are never stored.
- Setup: create the bot with @BotFather, create a public channel, add the bot as a channel admin with Post Messages, set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHANNEL`. Use the channel's **numeric id** (stable if the channel is renamed or made public); find it from the bot's `my_chat_member` update via `getUpdates`. Check with `npm run snapshot -- --test-alert`. Without both variables alerts are skipped, and the snapshot log shows `alerts.skipped`.
- Live setup (2026-12-12): bot `@fatherrrtrad_bot` posts to the public channel https://t.me/smartgap_alerts (id `-1005657713783`). Every page links to it.
- Sending (`sendPendingAlerts`, run at the end of every snapshot): only **after the snapshot transaction commits**, so a rolled-back snapshot never reaches the channel. Each event is claimed with `alerted_at` before sending, so overlapping runs never double-post; a failed send releases the claim and the next snapshot retries. An event is never announced as new more than 2 hours after it opened, so an outage does not dump a backlog. Alert failures are logged and never fail the snapshot.
- Verified 2026-12-12 in rolled-back transactions: one post on the first run, none on the second, and the claim released when sending fails.

Message (`formatAlert`, tested), plain text, link previews off:
```
🔀 New gap: BTC                      (🔁 Flipped: … / 🔀 Now high confidence: …)
Top traders are 39 points less bullish on BTC than everyone else.

Top traders: 13 long, 8 short (net +24%)
Everyone else: 74 long, 17 short (net +63%)
Hyperliquid funding: +11% a year, neutral

Top traders short: Trader A (2 days ago), Trader B (8 days ago), Trader C (today) and 5 more
Top traders long: Trader D (6 days ago), Trader E (110 days ago), Trader F (12 days ago) and 10 more

https://smartgap-puce.vercel.app/assets/crypto-btc
Not financial advice.
```
The funding line is omitted for assets not on Hyperliquid, reads "perp market leans long, against the signal" when funding leans the other way, and reads "(US market closed, unreliable)" for non-crypto assets outside US hours. The link points to the asset's page.

---

## 10. Centaur webhook (cut 2026-12-12)

Not built. Top traders opened one position in the 24 hours before the cut, so reacting in seconds instead of 15 minutes changes nothing a reader would notice. The design is kept for after the MVP.

Route `POST /api/webhooks/centaur`:
1. Read the **raw body** before parsing JSON.
2. Verify `Centaur-Signature: t=<unix>,v1=<hex>`: HMAC-SHA256 over `"<t>.<raw body>"`, keyed with `CENTAUR_WEBHOOK_SECRET` (including its `whsec_` prefix), compared with `crypto.timingSafeEqual`. Reject if `|now − t| > 300s`. A bad signature returns `401`.
3. Insert into `webhook_receipts(event_id)`. On a duplicate key, return `200` immediately (Centaur delivers at least once and may repeat).
4. If `type` is `trade_event.created` or `trade_event.deleted` (a position changed), call `takeSnapshot('webhook')`; the 60-second skip bounds how often that runs. Respond `2xx` within 10 seconds, running the snapshot in the background with `waitUntil` if needed.
5. Register the webhook with a one-off script (`scripts/register-webhook.ts`), not a UI.

The webhook is an enhancement. **Without partner access the system still runs fully on the 15-minute job.**

---

## 11. Configuration

```
CENTAUR_API_KEY=
DATABASE_URL=               # Neon
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHANNEL=           # the channel's numeric id, e.g. -100…
PUBLIC_BASE_URL=
```

All keys are server-side only. No `NEXT_PUBLIC_*` variable holds a secret.

---

## 12. Risks and open decisions

| # | Issue | Action | Due |
|---|---|---|---|
| R1 | ~~ToS: storage, derived data, public display~~ | Approved by Centaur (2026-12-12) | ✅ |
| R2 | ~~How Centaur computes `gap`~~ | Done: the endpoint is unusable; we compute our own signal (§3) | ✅ |
| R3 | Thin top-trader side: only 11 assets have ≥5 top traders | thresholds lowered (§3.3); review after 24 hours | 12-13 |
| R4 | ~~Vercel 5-minute cadence~~ | Hobby minimum is 15 minutes; acceptable | ✅ |
| R5 | The track record will have only about 4 days of data at submission | say so plainly in the demo; present it as accumulating | — |
| R6 | Centaur changes its source data, or we change the top-trader parameters | `snapshots.params` records parameters and top-trader count; mark changes on charts | — |
| R7 | HIP-3 stock perp funding is distorted outside US trading hours | "market closed" label (§3.6) | ✅ |

---

## 13. Verification log

- [x] `/v2/signals/smart-money` (2026-12-12 02:55 UTC): 9 results, all US stocks. `gap = |smart.netPercent − crowd.netPercent|` (unsigned). The `eligibleCount` denominator was 56 for smart and 367 for crowd. Median smart holders: 1. → Not used.
- [x] Open positions: 1,714 positions, 299 traders, 472 assets. Holders: BTC 112, NVDA 65, SP500 54, ETH 42, HYPE 36, ZEC 34, SOL 20. 32 assets have ≥10 holders.
- [x] Self-computed signal (snapshot #1): 46 top traders, 80 assets stored, 27 assets with ≥3 top-trader holders, 11 with ≥5, and 5 with |gap| ≥ 40 and ≥3 top-trader holders.
- [x] Hyperliquid: 179 markets on the main dex, 155 on `xyz`. 296 of 1,745 assets mapped. Snapshot #1 stored 62 markets.
- [x] Vercel Hobby: schedules run at most every 15 minutes.
- [x] ToS: Centaur approved storing snapshots, public display, and use after the hackathon (2026-12-12).
- [ ] Distribution after 24 hours: top-trader count, assets at `medium` or better, events opened.

---

## 14. Acceptance criteria

**Functionality**
- [ ] The snapshot job runs continuously for ≥ 48 hours before the deadline, with a ≥ 95% success rate.
- [x] `/board` loads in under 2 seconds (RSC reads the DB; no Centaur calls at render time) and shows a correct "Updated X min ago".
- [x] The gap chart on the asset page matches `pos_rows` (BTC: chart and card both −39; 21 live top-trader holders = 13L + 8S in the snapshot).
- [ ] Telegram channel: a real high-confidence alert is posted. (Setup verified 2026-12-12: test message delivered; production snapshot logs `alerts: {sent: 0}` with no skip.)
- [ ] At least one event has a real `ret_1d` before recording the demo (first possible: 2026-12-13 ~03:30 UTC).

**Tests (`node --test`, logic only, no extra dependency)**
- [x] `detectEvents`: opens after 2 snapshots, hysteresis on close, flips, closes after 3 missing snapshots, low confidence never opens.
- [x] `signalReturn`: long/short, against the benchmark, `null` (not 0) for a missing or frozen price. `benchmarkSlug`, `openedAtLaunch`, `closestQuote`. `summarize`: hit rate and median over known returns only. `isDue`.
- [x] `smartRoster` and `aggregate`: top 20%, one vote per trader, hedged traders skipped, USD prices only.
- [x] `usMarketOpen`: New York hours, weekdays only, DST-aware. `oiChange24h`: nearest sample within 1h of 24h earlier, null otherwise.
- [x] `formatAlert` and `describeGap`: wording by gap sign, headers, names, funding caveats. `alertKind`: recent, late and silent cases. `formatDigest`: ranking, thin samples, nothing to say.
- [x] `mapHlCoin`: main dex, `k*`, `xyz:`, overrides, no cross-class matches.

**Submission**
- [x] README: one-paragraph description, screenshot, 10-minute quickstart (clone → `.env` → `npm run db:migrate` → `npm run snapshot -- --assets` → `npm run dev`), methodology, limitations.
- [ ] Video ≤ 2 minutes on production with real data: board → asset detail → Telegram alert → track record.
- [ ] Post on X tagging @centaur_io. Submit the post link, the live link or repo, and the API key ID.

---

## 15. Timeline

| Day | Work | Done when |
|---|---|---|
| **12-12** ✅ | probe, signal redesign, Neon, schema, Centaur and HL clients, `takeSnapshot`, `detectEvents`, deploy, schedules, `/` board | first production snapshot; board shows real data |
| **12-13** | ~~`outcomes` job~~ (done 12-12); review §3.3 thresholds | outcomes recorded hourly ✅ |
| **12-13/14** | ~~Telegram channel alerts~~ (live 12-12, public) | a real alert arrives in the channel |
| **12-14/15** | ~~asset page, `/track-record`, design system~~ (done 12-12); ~~`/about`, landing page, redesign~~ (done 12-12); ~~review fixes~~ (12-12, `docs/superpowers/specs/2026-12-12-review-fixes-design.md`) | every Functionality criterion in §14 |
| **12-16** | README, video, X post; submit before **23:59 UTC**, keeping 6 hours of slack | submitted |

If time runs short, cut in this order: track-record split by `contrarian` → sparkline → asset-page charts. **Never cut:** snapshot, outcomes, Telegram alerts, board.
