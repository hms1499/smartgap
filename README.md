<div align="center">

<img src="src/app/icon.svg" width="72" alt="">

# smartgap

**See where top traders break from the crowd.**

smartgap splits about 300 traders who post on X and Telegram into the best performers and everyone else, then measures how far apart the two groups stand on every asset, every 15 minutes.

[**Live board**](https://smartgap-puce.vercel.app/board) · [**Telegram alerts**](https://t.me/smartgap_alerts) · [**Methodology**](https://smartgap-puce.vercel.app/about) · [**Quick start**](#quick-start)

![Next.js 16](https://img.shields.io/badge/Next.js-16-12324a) ![TypeScript](https://img.shields.io/badge/TypeScript-5-1f6f96) ![Postgres](https://img.shields.io/badge/Postgres-plain_SQL-1f6f96) ![Centaur API](https://img.shields.io/badge/data-Centaur_API-b0157e) ![Hyperliquid](https://img.shields.io/badge/data-Hyperliquid-12734a)

</div>

![The smartgap board: a map of every asset, with top traders' net position up and everyone else's across, above a table of the same assets](docs/board.png)

## Why

Most public callers agree with each other, so their consensus says little. The interesting moment is when the traders with the best records hold a **different** position from everyone else. Nobody can watch 300 accounts by hand to catch it, so smartgap does.

It answers three questions:

1. **Where do top traders and the crowd disagree?** One map and one table for crypto, stocks and commodities.
2. **Which way does the perp market lean?** Hyperliquid funding and open interest, next to each gap.
3. **Did past gaps mean anything?** Every signal is scored in public, and the losing ones stay on the page.

> [!NOTE]
> Whether a wide gap predicts returns is **unproven**. The [track record](https://smartgap-puce.vercel.app/track-record) exists to find out, and treats any hit rate on fewer than 20 scored signals as noise.

## What you get

<table>
<tr>
<td width="50%"><img src="docs/asset.png" alt="The BTC page: the gap in one sentence, both groups on a scale, price and gap history"></td>
<td width="50%"><img src="docs/share-card.png" alt="A link preview: top traders are 39 points less bullish on BTC than everyone else"></td>
</tr>
<tr>
<td><b>A page per asset.</b> The gap in one sentence, its history against price, who holds the asset, and links to their original posts.</td>
<td><b>Links that explain themselves.</b> Share an asset and the preview carries the current gap. The deeper the background, the wider the gap.</td>
</tr>
</table>

**Telegram alerts** go out when a gap opens or flips side with at least five traders in each group, or gets there later. Each one names the top traders on both sides. Once a day the channel also gets the three widest gaps. An example alert:

```text
🔀 New gap: BTC
Top traders are 45 points less bullish on BTC than everyone else.

Top traders: 10 long, 10 short (net 0%)
Everyone else: 66 long, 25 short (net +45%)
Hyperliquid funding: +11% a year, neutral

Top traders short: Trader A (2 days ago), Trader B (8 days ago), Trader C (today) and 7 more
Top traders long: Trader D (6 days ago), Trader E (110 days ago), Trader F (12 days ago) and 7 more

https://smartgap-puce.vercel.app/assets/crypto-btc
Not financial advice.
```

## How a gap is measured

| Step | Rule | SOL on 12 December 2026 |
|---|---|---|
| **1.&nbsp;Rank** | Traders with an open position and at least 10 scored calls, by median 30-day return since 1 January. The best 20% are the **top traders**. The rest are **everyone else**. | 46 top traders |
| **2.&nbsp;Count** | One vote per trader and asset, long or short, whatever the size. | top 2 long, 2 short; others 13 long, 3 short |
| **3.&nbsp;Net** | (longs − shorts) ÷ holders, for each group. | 0% and +63% |
| **4.&nbsp;Gap** | Top traders' net − everyone else's net. | **−63 points** |

A **signal** opens when the gap is 40 points or more in two snapshots in a row, with at least 3 holders in each group. It closes when the gap falls under 25 points, changes side, or the asset drops out of the data. Alerts need at least 5 holders in each group.

**Scoring** compares the asset with its market one and seven days later: BTC for crypto, the S&P 500 for stocks. Being less bullish on SOL was right if SOL lagged BTC, whatever the market did. A price that a closed market froze is not scored, and gaps that were already open when tracking began are listed but not counted.

The rules are pure functions with tests beside them: [`signal.ts`](src/lib/signal.ts) measures, [`rules.ts`](src/lib/rules.ts) opens and closes signals. [SPEC.md](SPEC.md) gives the reason for every threshold.

## Built on Centaur

Centaur turns posts on X and Telegram into verified positions and track records. Every number about traders in smartgap starts there.

| Endpoint | What smartgap does with it | When |
|---|---|---|
| `GET /v2/positions/open` | counts longs and shorts on every asset | every snapshot |
| `GET /v2/traders/stats` | ranks traders to pick the top group | every snapshot |
| `GET /v2/assets` | matches assets to Hyperliquid markets | daily |
| `GET /v2/feed` | links an asset page to the original posts | on view, cached |

A snapshot takes about 11 requests, or 44 an hour. The client is one small file: [`centaur.ts`](src/lib/centaur.ts).

Centaur returns the current state. smartgap adds **memory**: it keeps each snapshot for 30 days and every signal for good, which is what makes history and a track record possible. It stores links to posts, never their text.

## Architecture

```mermaid
flowchart LR
    X["Centaur API<br/>Hyperliquid API"] --> S & A
    S["snapshot job<br/>every 15 min"] --> D[(Postgres)]
    S -- after commit --> T[Telegram channel]
    O["outcomes job<br/>hourly"] <--> D
    D --> G["digest job<br/>daily"] --> T
    A["assets job<br/>daily"] --> D
    D --> W["Next.js pages"]
    W --> B([Browser])
```

- **The jobs have no public URL.** Vercel Schedules invokes them as private functions ([`vercel.json`](vercel.json)).
- **Pages never wait for Centaur.** They read Postgres. Only the holders and posts on an asset page are live, and they stream in after the rest.
- **An alert never outruns its data.** It is sent after the snapshot commits, and each event is claimed first, so two overlapping runs cannot post it twice.
- **Returns use one price source.** Entry, exit and the market they are compared with come from the same venue, because two sources can quote the same index ten times apart.
- **Missing is `null`, never 0.** A return without a usable price reads "not scored" and stays out of every average.

**Stack:** Next.js 16 (App Router, Cache Components), React 19, TypeScript, Postgres with plain SQL, Tailwind CSS 4. The map and charts are hand-built HTML and SVG, with no chart library.

## Quick start

You need [Node.js 24](https://nodejs.org), a Centaur API key ([centaur.io](https://www.centaur.io), user settings, API Keys) and a Postgres database. A free [Neon](https://neon.com) database works.

```bash
git clone https://github.com/hms1499/smartgap.git
cd smartgap
npm install
cp .env.example .env            # set CENTAUR_API_KEY and DATABASE_URL

npm run db:migrate              # create the tables
npm run snapshot -- --assets    # load the assets and take the first snapshot
npm run dev
```

Open <http://localhost:3000/board>. The board is full after one snapshot. Signals need two in a row, so run `npm run snapshot` once more to see them.

### Configuration

| Variable | Required | Purpose |
|---|---|---|
| `CENTAUR_API_KEY` | yes | positions, trader stats, assets and posts |
| `DATABASE_URL` | yes | Postgres connection string |
| `TELEGRAM_BOT_TOKEN` | no | bot that posts the alerts; must be an admin of the channel |
| `TELEGRAM_CHANNEL` | no | the channel's numeric id |
| `PUBLIC_BASE_URL` | no | base URL for links in alerts and previews |

> [!WARNING]
> With both `TELEGRAM_*` variables set, any snapshot can post to the channel, including one you run locally. Leave them empty while developing.

### Commands

| Command | What it does |
|---|---|
| `npm test` | runs the unit tests; needs no database or key |
| `npm run lint` | runs ESLint |
| `npm run build` | builds for production; reads the database, so migrate first |
| `npm run snapshot` | takes one snapshot now |
| `npm run snapshot -- --outcomes` | scores signals that are 1 or 7 days old |
| `npm run snapshot -- --test-alert` | posts a test message to the Telegram channel |

## Deploy

smartgap runs on Vercel, and the free Hobby plan is enough: its 15-minute minimum is the cadence the app uses.

```bash
npx vercel@latest link
npx vercel@latest env add CENTAUR_API_KEY production    # repeat for DATABASE_URL and any optional variable
npx vercel@latest deploy --prod
npx vercel@latest schedules invoke snapshot             # take the first snapshot now
```

Migrate the production database before the first deploy. Use `vercel@latest`, because older versions reject the `schedules` block.

## Project structure

```text
src/
├── app/            routes, job handlers and link-preview images
├── components/     the depth map, charts, and one folder per page
└── lib/            signal rules, API clients, jobs and queries, with tests beside them
db/schema.sql       the database schema, safe to apply again
scripts/            migrate and snapshot from the command line
SPEC.md             product rules, thresholds and the checks behind them
DESIGN.md           the design system: why gap is drawn as depth
```

## Known limits

- **Samples are small.** Few assets have five or more top traders, so one person can move a gap by many points. Each row shows how many traders are behind it.
- **Positions come from posts, not wallets.** Someone may hold more, less, or the opposite of what they say.
- **Positions can be old.** On 12 December 2026 half of the top traders' positions had been open for more than 61 days. Asset pages show the age of each one.
- **Funding on stock perps is unreliable while the US market is closed.** It is greyed out then.
- **The history is short.** Tracking began on 12 December 2026.

## License

[MIT](LICENSE). The Mona Sans font files in `assets/` keep their own [SIL Open Font License](assets/OFL.txt).

## Credits

Positions and trader records by [Centaur](https://www.centaur.io). Prices, funding and open interest by [Hyperliquid](https://hyperliquid.xyz). Typeface: [Mona Sans](https://github.com/github/mona-sans). Built for the [Centaur Builder Challenge](https://www.centaur.io/campaigns/builder-challenge).

<sub>Not financial advice. Returns exclude fees and slippage.</sub>
