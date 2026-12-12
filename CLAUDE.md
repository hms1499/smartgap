@AGENTS.md

# smartgap

Hackathon MVP for the Centaur Builder Challenge (deadline 2026-12-16 23:59 UTC). `SPEC.md` is the single source of truth for product rules, thresholds, data sources and the roadmap: read the relevant section before changing signal logic, jobs or pages, and update it in the same change.

## Conventions

- Write every repo file (docs, comments, commit messages) in English.
- Signal logic lives in pure functions (`src/lib/signal.ts`, `rules.ts`, `market.ts`; `map.ts` and `boardView.ts` for the map geometry and table filters) with a `*.test.ts` beside each; I/O stays in `snapshot.ts`, `board.ts` and the API clients. New logic ships with a test there.
- Imports carry explicit `.ts` extensions, because scripts and tests run on Node's native type stripping: write TypeScript that strips cleanly (no parameter properties, enums or namespaces).
- Plain SQL through the `postgres` driver. `db/schema.sql` is idempotent and applied with `npm run db:migrate`; a column change means editing it and SPEC §6 together, plus an explicit `alter` for the live Neon database.
- Missing data is `null`, never 0: prices, returns, gaps.

## Structure

- `src/app/` holds routes only: `page`, `layout`, `not-found`, `error` and the `api/jobs` schedule handlers. Pages stay thin: load data from `src/lib`, compose components. `/` is the landing page; every product page sits in the `(app)` group, whose layout draws the side rail.
- `src/components/ui` (design-system primitives), `map` (depth map and gap scales), `charts`, `layout`, `share` (link-preview images, with their static fonts in `assets/`), plus one folder per page (`landing`, `board`, `asset`, `track`) for its sections.
- `src/lib/format.ts` (formatting and `tone()`) and `src/lib/site.ts` (site URL, nav, `assetPath`) are shared by pages and alerts. Link to assets with `assetPath(slug)`.
- `DESIGN.md` is the design system: read it before changing UI, and use its tokens and components rather than one-off classes.

## Gotchas

- Use `npx vercel@latest`: the global Vercel CLI (v63) rejects the `schedules` object in `vercel.json`.
- Deploy with `vercel build --prod` then `vercel deploy --prebuilt --prod`, never while `next start` or another build is running, and curl every page afterwards: an overlapping build once shipped without `/track-record`. The repo sits in an iCloud-synced Desktop, which can leave `* 2.*` duplicates in `.next` and `.vercel/output` (delete both folders and rebuild) and in `src` after files move (compare with `git show HEAD:<file>` before deleting).
- Jobs are private schedule functions (`handleSchedule`, no public URL). Trigger one with `npx vercel@latest schedules invoke snapshot`. The Hobby plan caps cadence at 15 minutes.
- Hand-set secrets (`CENTAUR_API_KEY`, `TELEGRAM_*`) belong in `.env`: `vercel env pull` regenerates `.env.local` (Neon variables) and drops anything added there. The npm scripts load both.
- `TELEGRAM_CHANNEL` is the channel's numeric id, not a bot or channel @name.
- `cacheComponents` is on: pages read the DB through `'use cache'` + `cacheLife` functions, as in `src/lib/board.ts`.
- Compare prices only within one source: Centaur quotes some assets via an ETF instrument (its SP500 is ~1/10 of Hyperliquid's), and Hyperliquid `k*` markets are priced per 1,000 units.
- Funding on HIP-3 stock perps is unreliable while the US market is closed (`usMarketOpen`).
- Store links to X/Telegram posts, never their text.
- Constants and helpers exported from a `"use client"` file reach server components as client references (`NAV.map is not a function`): keep shared values in `src/lib`.
- Mona Sans's `tabular-nums` switches to monospaced, slashed-zero digits that clash with the text around them: do not use it.
- `cacheComponents` keeps the previous page mounted but hidden (`<Activity>`). Filters survive going back, and browser tests must select `:visible` elements.
- Kill `next start` and wait for it to exit before rebuilding: a dying server can revalidate `/` into the new `.next` with a stale stylesheet hash, and the page ships unstyled.

## Verify

`npm test`, `npx tsc --noEmit` and `npx next build` before calling work done. For UI changes, run `next start` and review Playwright screenshots at desktop and mobile widths before deploying.
