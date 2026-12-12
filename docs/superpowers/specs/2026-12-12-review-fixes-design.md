# Review fixes: an honest signal, an alert that fires, a page that names names

Status: approved for direct implementation by the user, 2026-12-12. `SPEC.md` stays the source of truth for product rules and is updated in the same change.

## Why

A product review on 2026-12-12, four days before the Centaur Builder Challenge deadline, found that people understand what a gap is but not what to do with it, and that the track record would misreport its first results. Measured that day:

- The SOXX price had not moved in 10 hours because the US market was shut. Its 1-day return would be 0 and count as a wrong signal.
- All four signals opened at 03:04 UTC, three minutes after the first snapshot. Those gaps existed before tracking began.
- SOL showed "Short signal open" while its top traders were 2 long, 2 short.
- `SPEC.md` §1 claims a gap predicts *relative* returns, but outcomes measured *absolute* ones. 86% of positions are long, so the record would mostly report whether the market rose.
- A signal that opens at medium confidence never alerts, even after it reaches high.
- PAXG read "not listed", although Hyperliquid's main dex lists it.
- The median top-trader position is 61 days old, and no page says so.

## Goals

1. Every number on the track record means what the page says it means.
2. Wording describes the disagreement and never reads as a trade recommendation.
3. A reader sees who disagrees, and how old their positions are, on the asset page and in the alert.
4. The Telegram channel has something in it every day.

## Non-goals

- No change to thresholds or to the top-trader definition. Lowering `GAP_OPEN` to get an alert for the demo would undermine the record.
- No backtest, no per-user bot, no order entry. The Centaur webhook and the `/check` command are cut.
- No trader names on the board or on share cards.
- The demo video and the X post are the user's.

## Constraints

- **No schema change.** The fix has to be live before 2026-12-13 04:07 UTC, when the outcomes job first scores a signal. A deploy that needs no migration is one step instead of two.
- The Hobby plan adds up to 15 minutes of jitter, and a schedule can deliver a run twice.
- Post text is never stored. Trader names are read live and not stored.

## Approaches

| Problem | Chosen | Not chosen |
|---|---|---|
| Frozen price | A price that has not moved at all is **not scored**. Covers weekends, holidays and halts in one rule. | A market calendar: more code, and it still misses holidays and halts. Rolling the exit to the next session: changes what "1 day" means. |
| Gaps open at launch | Compare `opened_at` with the first snapshot, and never prune that snapshot. | An `at_launch` column: needs a migration and a backfill. |
| Relative return | Subtract a benchmark from the same source and the same two snapshots. Nothing has been scored yet, so `ret_1d` and `ret_7d` can change meaning. | Separate raw and relative columns: a migration, and two numbers to explain. |
| Late high confidence | Alert on the latest snapshot's state. `confidence` stays the value at open. | Updating `confidence`: signals would move between groups after their outcome is partly known. |
| Digest sent once | Claim a row in `webhook_receipts`, which the cut webhook leaves unused. | A new table: needs a migration. |

## Design

### 1. Outcomes (`rules.ts`, `outcomes.ts`, `track.ts`, `snapshot.ts`)

- `signalReturn(direction, entry, exit, market)` returns the asset's move minus the market's, in the signal's direction. It is `null` when any price is missing or the asset's price has not moved at all.
- `benchmarkSlug(assetClass, slug)`: crypto is measured against `crypto-btc`, equities against `equities-sp500`. BTC, SP500 and every other class have no benchmark and use their own move.
- Both legs come from the entry's source and from the same two snapshots: the one the signal opened on, and the exit snapshot. If the benchmark has no price there, the return is `null`, never the raw move.
- Hyperliquid rows for the benchmarks are stored on every snapshot.
- `openedAtLaunch(opened, started)`: a signal opened within 30 minutes of the first snapshot was already open when tracking began. It stays in the log with its returns, marked as such, and counts in no rate, group or sample size.
- Pruning keeps the first snapshot, which "Tracking since" also depends on.
- A past-due return without a value reads "not scored" instead of "no price".

### 2. Wording

- Signals say "more long" or "more short", the map's own words, under a "Top traders" heading. The long and short words stay for people's actual positions.
- The asset page header says "Signal open": its `h1` already states the direction in full. The chart marker says "Signal opened".

### 3. Alerts (`alerts.ts`)

- `alertKind` (pure) decides from the latest snapshot: nothing unless the gap is at least `GAP_OPEN` with high confidence; `firmed` if the signal opened below high confidence; otherwise `flipped` or `new`, and only within 2 hours of opening.
- `firmed` has its own header, so an old gap is never announced as new. One alert per signal, as before.
- "Posted to Telegram" on the track record counts only signals that were high confidence at open. A later post would claim a return that came before it.
- An alert names up to three top traders per side with the age of their position, best record first. Names come from the snapshot already in memory, so this costs no request.

### 4. Daily digest

- `digest` job at 13:00 UTC, before the US open: the three widest high-confidence gaps of at least `AGREE` (10) points, with head counts and a link to the board.
- Sent at most once per UTC day. The claim is released if sending fails. Skipped when the latest snapshot is over 2 hours old or no gap qualifies.

### 5. Asset page and mapping

- The top traders on each side are named under the page title, up to three a side with the age of their position, the gap's side first.
- The holders table gains an "Opened" column, from the newest position on the trader's side.
- The Hyperliquid facts link to the market and show open interest in dollars.
- `PAXG` maps to the main dex market of the same name, from the next `assets` run.

### 6. Tooling

- ESLint ignores `.vercel/`, whose build output produced 41 false errors locally.

## Order of work

1. `rules.ts`, `outcomes.ts`: returns, benchmark, launch rule, with tests first.
2. `signal.ts`, `snapshot.ts`, `alerts.ts`: sides, alert kinds, names, digest, mapping, with tests first.
3. `track.ts`, `asset.ts` and the pages: launch marks, wording, holders, Hyperliquid facts.
4. `vercel.json` and the digest route.
5. `SPEC.md`, `README.md`, `DESIGN.md`.

## Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npx next build`.
- The SQL paths (outcomes against a benchmark, late alert, digest claim, pruning) run against a throwaway local Postgres, with a fake sender. Nothing is written to production or posted to the channel.
- Screenshots of the asset page, track record and landing page at desktop and mobile widths.
