# smartgap design system

smartgap measures one thing: how far top traders sit from everyone else. The interface reads like a measuring instrument. It is quiet and graduated, with one bold element: the **gap ruler**. Tokens live in `src/app/globals.css`, and components in `src/components/`.

## Principles

1. **Measure, don't decorate.** Each line, tick and colour stands for data. Ticks are graduations, rules separate rows, and a coloured bar marks an open signal. Nothing is added for ornament.
2. **The sentence leads.** Every page opens with a plain-English headline (`describeGap`, the track-record result), set at display size. Numbers back it up underneath.
3. **One bold element.** The gap ruler is the only large graphic and has the only animation. Everything around it stays small and calm.
4. **Colour carries meaning.** `long` and `short` only ever mean a side or the sign of a value. Grey means the data is missing, thin or unreliable (closed market, low confidence).
5. **Missing data is spoken, not zeroed.** Write "n/a", "pending", "no price" or "not listed". Never render 0 for a value that is missing.

## Colour

| Token | Hex | Use |
|---|---|---|
| `fog` | `#eceef1` | page background |
| `panel` | `#f7f8fa` | raised surface: `Notice` |
| `ink` | `#18212c` | text, top-trader dot, primary button |
| `muted` | `#5f6975` | secondary text and labels (4.9:1 on fog) |
| `rule` | `#d3d8de` | hairlines, axes, link underlines |
| `long` | `#1d7357` | long side, positive values |
| `short` | `#b23a2e` | short side, negative values |

Choose a side or sign colour with `tone()` from `src/lib/format.ts`. Write no ad-hoc `text-long` ternaries.

## Type

Schibsted Grotesk is the only family. The scale follows classical steps:

| Class | Size | Use |
|---|---|---|
| `text-display` | 60 | page headline, desktop (`text-title md:text-display`) |
| `text-title` | 36 | page headline on mobile, error and empty states |
| `text-heading` | 21 | section titles (`Section`) |
| `text-base` | 16 | body |
| `text-sm` | 14 | tables, captions, meta lines |
| `text-micro` | 12 | axis labels, the second line in a table cell |

- Weights: 400 for body text; 600 for headlines, symbols and the gap; 500 for a side word and the active nav item.
- Sentence case everywhere. No all-caps labels and no eyebrow text above headings.
- Do not use `tabular-nums`. Schibsted's tabular figures put wide gaps around `:`, `.` and `%`. Right-align numeric columns with `.num` instead.
- Negative numbers use the typographic minus (U+2212), via `signed()` and `pct()`.

## Layout

- One column, left-aligned, `max-w-6xl` with `px-5`. Running text is capped at `max-w-2xl` (≈70 characters), and headlines at `max-w-4xl`.
- Rhythm: 64px between sections (`Section`), 16px from a heading to its content, and 40px from a headline to the ruler.
- Tables scroll sideways on small screens. Secondary columns drop out at `sm` / `md` / `lg`, and the first three columns (asset, dumbbell, gap) are always shown.

## Motion

On load, the gap ruler's two dots open out from the midpoint of the gap and the bracket widens: `animate-caliper` and `animate-caliper-span`, run under `motion-safe:` only. There are no other entrance animations. Hover states change only colour.

## Components

| Component | Where | Notes |
|---|---|---|
| `SiteHeader`, `NavLinks`, `SiteFooter` | `components/layout` | rendered once by the root layout; `NavLinks` marks the current page through `usePathname` inside `Suspense` |
| `Section` | `components/ui` | a titled section with an optional muted description |
| `ButtonLink` | `components/ui` | `primary` (ink) or `secondary` (outline); internal hrefs use `next/link` |
| `Notice` | `components/ui` | a caveat the reader must not miss |
| `Facts` | `components/ui` | aligned label and value pairs (`dl`) |
| `Side`, `Return` | `components/ui/Value` | a side word coloured by side; a return coloured by sign, or "pending" / "no price" |
| `RelativeTime` | `components/ui` | "5 min ago"; turns red past 35 minutes |
| `GapRuler` | `components/charts/Dumbbell` | the hero: a graduated scale, the caliper bracket labelled "N points apart", and a dot key |
| `Dumbbell` | `components/charts/Dumbbell` | the row version, with ticks at ±50 |
| `DotKey` | `components/charts/Dumbbell` | the inline legend dot (filled for top traders, ring for everyone else) |
| `Sparkline`, `TimeChart` | `components/charts` | 24h gap per row; 7-day price over gap |
| `.data-table` | `globals.css` | the single table style; add `.num` to numeric cells and headers |
| `link` | `globals.css` | the inline text link utility |

The mark (header) is a filled dot and a ring joined by a line: the product in one glyph.
