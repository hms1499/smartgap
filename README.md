# smartgap

**See where top traders break from the crowd.** smartgap takes the positions of about 300 traders who post on X and Telegram, splits them into the best performers and everyone else, and measures how far apart the two groups stand on every asset. It does this every 15 minutes, posts wide gaps to Telegram, and keeps a public score of whether they meant anything.

Live: **https://smartgap-puce.vercel.app** · Alerts: **https://t.me/smartgap_alerts** · Built on the [Centaur API](https://docs.centaur.io/guides/quickstart) for the [Centaur Builder Challenge](https://www.centaur.io/campaigns/builder-challenge)

![The board: every asset on a map of top traders' net position against everyone else's, above a table of the same assets](docs/board.png)

## What it does

- **Board** (`/board`): every asset on one map. On the sand strip both groups agree; the deeper the water, the wider the gap. The table below gives the numbers and says what each row means.
- **Asset page** (`/assets/crypto-sol`): price and gap history, who holds the asset, and links to the posts their positions came from.
- **Telegram alerts**: one message when a high-confidence gap opens or flips side.
- **Track record** (`/track-record`): every signal, with its return 1 and 7 days later. Losing signals stay on the page.

Whether a wide gap predicts returns is **unproven**. The track record exists to find out, and the site says so until there are 20 scored signals.

## How a gap is measured

1. Rank every trader with an open position by median 30-day return since 1 January. At least 10 scored calls are needed. The best 20% are the **top traders**, the rest are **everyone else**.
2. Each trader has one vote per asset, long or short, whatever the size. Longs minus shorts, as a share of holders, is the group's **net position**, from −100% to +100%.
3. **Gap = top traders' net − everyone else's net.** On SOL, top traders 2 long and 2 short (0%) against 13 long and 3 short (+63%) is a gap of −63.
4. A **signal** opens when the gap is 40 points or more in two snapshots in a row with at least 3 traders on each side. It closes under 25 points, when it flips, or when the asset drops out.

The rules are pure, tested functions in [`src/lib/signal.ts`](src/lib/signal.ts) and [`src/lib/rules.ts`](src/lib/rules.ts). [SPEC.md](SPEC.md) explains every threshold.

## How it uses Centaur

| Endpoint | Used for |
|---|---|
| `GET /v2/positions/open` | every open position, the input to every gap |
| `GET /v2/traders/stats` | 30-day returns and scored calls, to pick the top traders |
| `GET /v2/assets` | the asset catalogue, matched to Hyperliquid markets |
| `GET /v2/feed` | links to the original posts on the asset page |

That is about 11 requests per snapshot, or 44 an hour. Centaur returns the current state only; smartgap stores each snapshot, which is what makes the history, the signals and the track record possible. Post text is never stored, only links. Funding, open interest and prices come from Hyperliquid's public API, which needs no key.

## Run it locally

You need **Node 24**, a **Centaur API key** (centaur.io, user settings, API Keys) and a **Postgres database** (a free [Neon](https://neon.com) one works).

```bash
npm install
cp .env.example .env              # fill in CENTAUR_API_KEY and DATABASE_URL
npm run db:migrate                # create the tables
npm run snapshot -- --assets      # load the asset catalogue, then take the first snapshot
npm run dev                       # http://localhost:3000/board
```

The board fills in after that one snapshot. Signals need two in a row, so run `npm run snapshot` again to see them. Leave the `TELEGRAM_*` variables empty while developing: with both set, a snapshot can post to the channel.

| Command | Does |
|---|---|
| `npm test` | unit tests for the signal, market, map and alert logic; no database needed |
| `npm run build` | production build; reads the database, so migrate first |
| `npm run snapshot` | one snapshot now |
| `npm run snapshot -- --outcomes` | score signals that are 1 or 7 days old |
| `npm run snapshot -- --test-alert` | post a test message to the Telegram channel |

## Deploy

The app is built for Vercel. [`vercel.json`](vercel.json) schedules the three jobs (snapshot every 15 minutes, outcomes hourly, assets daily) as private functions with no public URL.

```bash
npx vercel@latest link
npx vercel@latest env add CENTAUR_API_KEY production     # and DATABASE_URL, TELEGRAM_*, PUBLIC_BASE_URL
npx vercel@latest deploy --prod
npx vercel@latest schedules invoke snapshot              # do not wait for the first run
```

Use `vercel@latest`: older CLIs reject the `schedules` block.

## How it fits together

```
Vercel Schedules ──▶ snapshot (15 min) ──▶ Centaur + Hyperliquid
                          │
                          ├──▶ Postgres ──▶ Next.js pages
                          └──▶ Telegram channel
```

Next.js 16 (App Router), Postgres with plain SQL, Tailwind 4. The map and charts are hand-built HTML and SVG.

| Path | Contains |
|---|---|
| `src/lib` | signal rules, API clients, jobs and queries, with tests beside them |
| `src/app` | routes and job handlers |
| `src/components` | the map, charts and page sections |
| `db/schema.sql` | the schema, safe to run again |
| `SPEC.md`, `DESIGN.md` | product rules and design system |

## Limits

- Samples are small: few assets have five or more top traders, so one person can move a gap by many points.
- Positions come from what traders post, not from their wallets.
- Funding on stock perps is unreliable while the US market is closed, and is greyed out then.

Not financial advice. Returns exclude fees and slippage.
