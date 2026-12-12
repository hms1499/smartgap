---
version: 1
slug: "src-app-app-board-page-tsx"
primary_target: "src/app/(app)/board/page.tsx"
related_targets: ["src/app/page.tsx"]
---

# Board and product surfaces

Scope: full visual replacement of every smartgap page. `/board`, `/assets/[slug]`, `/track-record` are Operate; `/about` is Read; `/` is Persuade. One world carries all of them.
Audience and job: a daily Hyperliquid perp trader scanning for the asset that changed, then verifying it. Secondary: a phone reader arriving from a Telegram alert on an asset page.
Scene: a third tab beside two black exchange windows, opened for thirty seconds many times a day, so the sheet is light and reads at a glance.
Proof: live positions, live funding, the self-recorded track record with its sample size.
Constraints: PRODUCT.md, SPEC.md §3 rules, existing asset URLs, post text never shown.

## Direction contract

- THESIS: The gap is depth. Agreement between top traders and everyone else is land; the further an asset sits from it, the deeper and bluer the water. It refuses the black terminal with green and red numbers.
- OWN-WORLD: Buff land for wayfinding only (rail, landing header). Flat stepped blue tints for |gap| at 25 and 40. Navy ink. Magenta overprint for signals and the alerts action only. A green cone means long and a red can means short. Mona Sans, widened for headings.
- STORY: The trader sees which assets lie past the 40 contour, hovers one to isolate it in map and table, opens it, checks who holds it and the history, and can look up whether past signals were right.
- FIRST VIEWPORT: `/board` has a 250px buff rail (wordmark, asset search, navigation, open signals, Telegram button), then a headline counting open gaps, the depth map of every asset (everyone else across, top traders up), filters, and the sortable table. `/` sets the headline on buff land that runs into the same live map full-bleed, with "Open the board" as the primary action.
- FORM: Bathymetric sea chart, position 5 of the grounded list; seed:c3552a69d761179f. Signature interaction: pointing at a row or a mark isolates it in both. Motion: on `/` each asset sinks from the agreement strip to its measured gap, once.
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Chosen sketch: `.impeccable/mocks/decision/assigned.html`
