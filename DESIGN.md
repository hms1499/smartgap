---
name: smartgap
description: A light sea chart of where top traders stand apart from everyone else. The gap is depth.
colors:
  land: "#f2d27a"
  land-edge: "#d3a944"
  sand: "#f7e5ae"
  shoal: "#cfe8f0"
  shelf: "#93c9db"
  deep: "#56a5c4"
  contour: "#1f6f96"
  sheet: "#f5fafb"
  paper: "#ffffff"
  ink: "#12324a"
  muted: "#476272"
  rule: "#c7dce4"
  signal: "#b0157e"
  long: "#12734a"
  short: "#c0321f"
typography:
  display:
    fontFamily: "Mona Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "4.75rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.035em"
    fontVariation: "'wdth' 112"
  headline:
    fontFamily: "Mona Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 112"
  title:
    fontFamily: "Mona Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 112"
  heading:
    fontFamily: "Mona Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: "1.625rem"
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 112"
  body:
    fontFamily: "Mona Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
  data:
    fontFamily: "Mona Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.25rem"
  micro:
    fontFamily: "Mona Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: "1rem"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  dialog: "10px"
  xl: "12px"
  full: "9999px"
spacing:
  gutter: "20px"
  gutter-product: "32px"
  gutter-landing: "40px"
  heading-gap: "16px"
  section: "56px"
  landing-section: "80px"
  landing-section-wide: "112px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.data}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.contour}"
  button-secondary:
    textColor: "{colors.ink}"
    typography: "{typography.data}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-signal:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.paper}"
    typography: "{typography.data}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-signal-hover:
    backgroundColor: "#8f0f66"
  nav-link:
    textColor: "{colors.ink}"
    typography: "{typography.data}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  nav-link-hover:
    backgroundColor: "{colors.sand}"
  nav-link-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  search-trigger:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.muted}"
    typography: "{typography.data}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 12px"
  map-readout:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.data}"
    rounded: "{rounded.lg}"
    width: "284px"
    padding: "14px"
---

# Design System: smartgap

## Overview

**Creative North Star: "The Sea Chart"**

smartgap draws disagreement as depth. Where top traders and everyone else agree, there is land; the further an asset sits from agreement, the deeper and bluer the water. The depth map is the one large graphic, and the bars, the history chart and the About legend repeat its colours with the same meaning.

The page is a light sheet with navy ink, read at a glance beside dark exchange windows. Tints are flat, edges are ruled and nothing glows. Every page opens with a sentence that states the finding; the numbers follow.

Tokens live in `src/app/globals.css`, components in `src/components/`. Look up a token or component here before writing a class. In Tailwind a colour token `ink` is `bg-ink`, `text-ink` or `var(--color-ink)`.

**Key Characteristics:**
- Buff land for finding your way, stepped blue water for the size of a gap.
- Navy ink on a pale sheet, one light theme.
- One variable typeface, widened for headings.
- Side is a shape first and a colour second: green cone long, red can short.
- Magenta appears only where a signal or the alerts action is.
- Flat surfaces; only floating panels cast a shadow.

## Colors

A printed chart palette: buff, sand, three flat blues and navy, with magenta overprinted for what needs attention.

### Primary
- **Ink** (#12324a, `ink`): text, plotted dots, data lines, axis graduations, primary button, the current navigation item, the landing alerts band.
- **Buff land** (#f2d27a, `land`): the product rail, the landing and 404 headers, the landing's closing band, the browser theme colour. Nowhere else.
- **Land edge** (#d3a944, `land-edge`): dividers on buff.

### Secondary: the depth scale
Use `depth()` in `src/lib/map.ts` to choose a step; never compare thresholds in a component.

| Token | Hex | Gap in points, either sign | Meaning |
|---|---|---|---|
| `sand` | #f7e5ae | under 10 | agreement |
| `shoal` | #cfe8f0 | 10 to under 25 | a small difference; an open signal closes here |
| `shelf` | #93c9db | 25 to under 40 | a clear difference, not yet a signal |
| `deep` | #56a5c4 | 40 and over | wide enough to open a signal |
| `contour` | #1f6f96 | the lines at 25 and 40 | threshold line |

The tokens also have a few fixed interface jobs. Do not add to this list:
- `sand`: hover on buff, the strip in the logo, selected text on ink.
- `shoal`: hover on light controls, the active table row (at 60%), the selected search result, empty states, notices, loading bars and empty meter cells; body text on ink.
- `shelf`: link underlines, sparkline threshold lines, scrollbar; secondary text on ink.
- `contour`: primary button hover, filled meter cells, the logo's water. `src/app/icon.svg` repeats the logo with literal hex values; change both together.

### Tertiary
- **Signal magenta** (#b0157e, `signal`): the ring on a map mark, the "signal open" text, the opening line on the history chart, the "Get Telegram alerts" button.
- **Long green** (#12734a, `long`): the long cone, the word "long", positive returns.
- **Short red** (#c0321f, `short`): the short can, the word "short", negative returns. Not for warnings: stale data is `ink` at medium weight, and the words say why.

### Neutral
- **Sheet** (#f5fafb, `sheet`): page background.
- **Paper** (#ffffff, `paper`): inputs, floating panels, the gap scale's track, text on ink and magenta.
- **Muted** (#476272, `muted`): secondary text, table headings, missing or unreliable values.
- **Rule** (#c7dce4, `rule`): table rows, section dividers, chart gridlines.

### Contrast
- `ink` is readable on every surface (4.8:1 on `deep`, its lowest).
- `muted` is for `sheet`, `paper`, `sand` and `shoal` (5.1:1 or better). It fails on `land` (4.4:1), `shelf` and `deep`.
- `long`, `short` and `signal` text belongs on `sheet` or `paper`. All three fall below 4.5:1 on `land`.
- Text on the map is always `ink`. Side marks there carry a `paper` outline, because green and red alone are about 2:1 on `deep`.

### Named Rules
**The Land Rule.** Buff means "you can navigate from here". Never put it behind data or use it as an accent; on the map, bars and history chart, agreement is `sand`.

**The Depth Rule.** On data, a blue step states the size of a gap and changes only at 10, 25 and 40 points. Never use the steps as a category palette or to decorate a section.

**The Magenta Rule.** Magenta marks a signal or the alerts action. Any other button, badge, link or highlight uses ink.

**The Buoy Rule.** A side always has its shape: a green cone for long, a red can for short, through `SideMark` or `Side`. Colour alone never says long or short.

## Typography

**Display, body and data font:** Mona Sans through `next/font` with its width axis (`--font-mona`), falling back to `ui-sans-serif, system-ui, sans-serif`. Headings are bold and widened to 112%, which gives them the weight of chart lettering without a second family.

### Hierarchy
Base styles set weight, width and tracking on `h1` to `h3`; add only the size.

| Role | Size and leading | Weight | Use |
|---|---|---|---|
| Display | 2.75rem, 4rem from `md`, 4.75rem from `xl` (`text-display`); leading 1; tracking −0.035em | 700 | landing `h1` only |
| Headline | 2rem, 2.5rem from `md`; leading 1.1 | 700 | landing section `h2`; the closing band goes to 3rem |
| Title | 1.875rem / 1.15 (`text-title`), 2.5rem from `md` | 700 | product page `h1`; the board, error and not-found pages stay at 1.875rem |
| Heading | 1.25rem / 1.625rem (`text-heading`) | 700 | product section `h2` |
| Subheading | 1rem | 650 | `h3` |
| Body | 1rem, leading 1.625 (`leading-relaxed`) | 400 | prose, at most 42rem wide (`max-w-2xl`) |
| Data | 0.875rem / 1.25rem (`text-sm`) | 400, 600 for key values | tables, facts, controls, captions |
| Micro | 0.75rem / 1rem (`text-micro`) | 400 to 600 | axis ticks, second lines in a table cell |

The landing introduction is 1.0625rem. Map labels are 13px, or 17px for an open signal. On the landing map one signal adds a two-line 13px explanation (`explain`), dropped when it does not fit; below `md` the same sentence stands under the map.

### Named Rules
**The Sentence Rule.** The `h1` states the finding in plain English ("4 signals open, widest on SOXX"). Build asset sentences with `describeGap`.

**The No Label Above Rule.** Nothing sits above a heading: no kicker, category or step number. Context goes below it.

**The Proportional Figures Rule.** Never use `tabular-nums`: Mona Sans switches to monospaced digits with slashed zeros. Align numbers by right-aligning the column (`.num`).

## Layout

- **Product pages** (`src/app/(app)/layout.tsx`): a 15.5rem buff rail, sticky and full height from `lg` (1024px), then the content. Below `lg` the rail is a two-row header and its open signals list is hidden.
- **Content width:** at most 84rem. Side padding is 20px, then from `md` 32px in the product and 40px on the landing.
- **Landing:** the map and bands run the full width; text inside them keeps the 84rem container. Sections have 80px vertical padding, 112px from `md`.
- **Rhythm:** `Section` sets 56px above a section and 16px from heading to content. Related items sit 8 to 12px apart and column gaps are 48px in the product, 64px on the landing.
- **Asset page:** main column plus a 20rem side column from `xl` (1280px); one column below.
- **Map height:** 25rem, 27rem from `md` on the board; 27rem, 32rem from `md` on the landing.
- **Breakpoints:** Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536.
- **Tables on small screens:** drop lower-priority columns (`hidden md:table-cell`) and keep the asset, side and result. `overflow-x-auto` is the fallback.

## Elevation & Depth

The interface is flat. Regions are separated by tint and by 1px `rule` lines. A shadow means a panel floats above the page.

### Shadow Vocabulary
- **Float** (`box-shadow: 0 10px 28px -8px rgb(18 50 74 / 0.35)`, `shadow-float`): the map readout.
- **Dialog** (`box-shadow: 0 24px 60px -12px rgb(18 50 74 / 0.5)`): the asset search, over an ink backdrop at 45%.

### Motion
- **Sink** (`motion-safe:animate-sink`, 1100ms, `cubic-bezier(0.16, 1, 0.3, 1)`): each landing mark moves from the agreement strip to its measured gap, once, when 40% of the map has scrolled into view.
- **State changes:** 150ms colour transitions; 200ms opacity when the map isolates a mark.
- **Loading:** `Skeleton` pulses with `motion-safe`.

### Named Rules
**The One Entrance Rule.** The sink on the landing map is the only entrance motion, and it is `motion-safe`. Nothing else animates into view.

## Shapes

- **Controls and notices:** 6px (`rounded-md`).
- **Board map, map readout, empty state:** 8px (`rounded-lg`). The landing map is full-bleed and square.
- **Search dialog:** 10px. **Example message:** 12px (`rounded-xl`).
- **Small swatches and the large scale's track:** 4px (`rounded-sm`).
- **Dots:** round. Filled means top traders, a ring means everyone else. On the map a dot is one asset, or several on the same point; a magenta ring means a signal is open.
- **Lines:** rules and gridlines 1px; contours 0.75px at 25 and 1.75px at 40 points.
- **Focus:** 2px ink outline, offset 2px.
- **Icons:** `lucide-react` line icons at 14 to 16px, for search, sorting and axis arrows only.

## Components

Components are plain and ruled: tint, line and shape, with no card around a section.

### Where each one lives

| Component | File under `src/components/` | Use |
|---|---|---|
| `ButtonLink`, `buttonClass` | `ui/ButtonLink.tsx` | every button; `buttonClass` styles a real `<button>` |
| `Section` | `ui/Section.tsx` | titled product section with the standard rhythm |
| `SideMark`, `Side`, `Lean`, `Return` | `ui/Value.tsx` | side shape, a person's side (long, short), a signal's direction (more long, more short), signed return |
| `Facts` | `ui/Facts.tsx` | label and value rows |
| `Notice` | `ui/Notice.tsx` | a caveat the reader must not miss; not used on any page yet |
| `RelativeTime` | `ui/RelativeTime.tsx` | data age; warns when older than 35 minutes |
| `Skeleton` | `ui/Skeleton.tsx` | loading rows; pass a `label` |
| `NotFoundMessage` | `ui/NotFoundMessage.tsx` | both not-found pages |
| `DepthMap` | `map/DepthMap.tsx` | every asset on the chart; geometry in `src/lib/map.ts` |
| `GapScale`, `GapScaleLarge` | `map/GapScale.tsx` | one asset's two net positions, in a row or full size |
| `HistoryChart` | `charts/HistoryChart.tsx` | price above gap on one time axis |
| `Sparkline` | `charts/Sparkline.tsx` | 24h gap in a table row |
| `BoardWorkspace`, `BoardTable` | `board/` | filters, map and table sharing one active asset |
| `SiteRail`, `NavLinks`, `AssetSearch`, `Logo`, `SiteFooter` | `layout/` | product frame and navigation |
| `assetCard`, `siteCard` | `share/cards.tsx` | link-preview images; an asset card takes its gap's depth colour as background. `next/og` cannot read CSS variables, so the hex values are repeated there: change both together |
| `LandingHeader`, `GapMeasured` | `landing/` | landing and 404 header; the worked example |
| `PositioningFacts`, `HyperliquidFacts`, `WhoDisagrees`, `AssetHolders`, `AssetPosts`, `AssetSignals` | `asset/` (the first two in `AssetMarket.tsx`) | asset page sections |
| `SampleMeter`, `OutcomeGroups`, `SignalLog` | `track/` | sample size, results by group, every signal |

CSS classes in `src/app/globals.css`: `.data-table` for every table, with `.num` on numeric cells, and `link` for inline links.

### Buttons
Solid and compact. 40px high (`md`) or 48px (`lg`), semibold, 6px corners.
- **Primary:** ink with paper text; hover `contour`. One per group.
- **Secondary:** ink text with an ink border at 40%; hover a full ink border and a 5% ink fill.
- **Signal:** magenta with paper text; hover #8f0f66. Only for "Get Telegram alerts". Beside a primary button the alerts action uses secondary, as in the landing hero.

### Navigation
Text links on buff with 8px by 12px padding. Hover is `sand`; the current page is ink with paper text and `aria-current`. Asset pages count as Board.

### Inputs and filters
- **Asset search:** a paper button that opens the dialog with ⌘K, Ctrl K or `/`. The selected result is `shoal`.
- **Segmented filter:** 36px high, paper with an ink border at 25%. The pressed segment is ink; each segment shows its count.
- **Checkbox:** the native control with `accent-ink`, in a label at least 36px high.

### Tables
Ruled rows with no zebra and no outer border. Headings are `muted` at 500 weight. Numbers are right-aligned. A sorted heading turns ink and shows its arrow. The symbol is a semibold link, with class and thin sample in micro text below.

### Depth map
- Everyone else's net position runs across and top traders' runs up, on one shared range, so agreement is the diagonal.
- Filtering never changes the scale. Low-confidence assets are never plotted.
- Assets on the same point share a mark. A label that does not fit appears on hover or focus.
- Pointing at or focusing a mark or a table row isolates it: other marks drop to 30% and the row is tinted.

### Gap scales
An axis from −100% to +100%. The bar between the two dots takes the depth colour of the gap. A missing side draws no dot and no bar.

### History chart
Ink lines for price and gap; the gap sits on its depth bands. Lines break where data is missing. Pointer, touch and arrow keys read any snapshot.

### Sparkline
Every row uses the same ±100 point scale (wider gaps stop at the edge), dashed lines at ±40 and the same 24h clock. Hours without data stay empty; fewer than two points reads "collecting".

### Missing data
| Case | Text |
|---|---|
| No value | n/a |
| Return not due yet | pending |
| Return due, no usable price | not scored |
| Not on Hyperliquid | not listed |
| Too little history | collecting |

Format values with `signed`, `pct`, `utc` and `longDate` from `src/lib/format.ts`, which write a real minus sign and turn `null` into "n/a". An unreliable value stays visible in `muted` with its reason below ("market closed").

## Do's and Don'ts

### Do:
- **Do** choose gap colours with `depth()`, so every surface changes step at 10, 25 and 40.
- **Do** show a side with `Side` or `SideMark`, a signal's direction with `Lean`, and a return with `Return`. A signal is never "long" or "short": that reads as a trade to take.
- **Do** open each page with a sentence that states the finding.
- **Do** say why a value is missing, in words.
- **Do** show the sample size beside any hit rate, and call rates under 20 scored signals noise.
- **Do** keep all sparklines on one scale and one 24h clock.
- **Do** give a mouse interaction the same result on keyboard focus.
- **Do** use `Section`, `Facts`, `.data-table` and `ButtonLink` before writing new markup.

### Don't:
- **Don't** put `land` behind data or use it as an accent.
- **Don't** use the blue steps as decoration or as a category palette.
- **Don't** use `signal` for anything except signals and the alerts action.
- **Don't** show long or short by colour alone.
- **Don't** use `tabular-nums`.
- **Don't** put a label above a heading.
- **Don't** render 0 for a missing value.
- **Don't** scale a sparkline to its own data.
- **Don't** add another entrance animation, or any movement without `motion-safe`.
- **Don't** put `muted`, `long`, `short` or `signal` text on `land`, `shelf` or `deep`.
- **Don't** wrap sections in cards or add shadows to anything that does not float.
