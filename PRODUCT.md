# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A discretionary perp trader on Hyperliquid who follows callers on X and Telegram, opens smartgap daily, and cannot track about 300 of those callers by hand. The job: see where traders with proven records are positioned differently from everyone else, then verify one asset before acting. This daily user wins every trade-off (confirmed 2026-12-12).

Secondary: people arriving from a Telegram alert, who land on one asset page, often on a phone; first-time visitors from X and the Centaur Builder Challenge judges, who land on `/`.

## Product Purpose

smartgap tells you when the traders with the best track records are positioned differently from everyone else, and whether the perp market is crowded on the same side. It is a positioning tool, not a signal service: it shows the disagreement and leaves the trade to the user. Success is a trader who returns daily and who can check, from the public track record, whether the gap has predicted anything.

## Positioning

Every trader with an open position is scored on their own 30-day record, split into top traders and everyone else, and measured on one scale per asset every 15 minutes. The system stores its own history and scores its own signals in public, with nothing removed afterwards. The hypothesis that a large gap predicts returns is unproven and is stated as such.

## Operating Context

Used beside Hyperliquid, X and Telegram. Alerts are pushed to a public Telegram channel; each links to the asset page. Data refreshes every 15 minutes. Roughly half the covered assets are US stocks, whose perp funding is unreliable while the US market is closed.

## Capabilities and Constraints

- `/` introduces the product; the working board lives at `/board` (confirmed 2026-12-12). Asset pages at `/assets/[slug]` keep their URLs, because posted alerts link to them.
- Board filtering and sorting, asset search with a keyboard shortcut, interactive history charts, and an About page on methodology are in scope (confirmed 2026-12-12).
- No login, wallet connection, order entry, payments or localisation. UI is English only.
- Rules, thresholds and data sources: `SPEC.md`.
- Terms: "top traders", "everyone else", "gap" (points, −200 to +200), "signal" (open/closed), "confidence" (high/medium/low), "funding" (annualised).
- Post text from X and Telegram is never stored or shown; link to it.
- Missing data is stated in words ("n/a", "pending", "not listed"), never shown as 0.

## Brand Commitments

The name smartgap. No visual commitments: the previous look and logo may be replaced entirely (confirmed 2026-12-12).

## Evidence on Hand

- Live data: positions of about 300 tracked traders across about 80 assets, refreshed every 15 minutes since 2026-12-12.
- A self-recorded track record that is days old. Sample size is always shown and rates below 20 scored signals are called noise.
- Public Telegram channel: https://t.me/smartgap_alerts
- Absent, never to be fabricated: users, testimonials, performance claims, partner endorsements.

## Product Principles

1. Show the disagreement, not a recommendation.
2. Every claim can be checked one click deeper, down to the original post.
3. State sample size and weakness as plainly as strength.
4. Missing or unreliable data is said out loud.
5. A returning trader should reach the one asset that changed in seconds.

## Accessibility & Inclusion

Long and short are never distinguished by colour alone. Keyboard access and reduced motion are respected.
