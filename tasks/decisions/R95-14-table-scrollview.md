# R95-14 ScrollView and Table — decision record

Date 2026-12-14. Task R95-14. The yardstick is the R95-8 harness, now at 128 cases (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip, 9 Slider,
9 TreeView, 9 Table and ScrollView) over 59 themes, of which 4 are captured as pixels. This record
says what was ported and the contract it keeps, the scroll-region and sort-header models the port
adds, how the reference's styles were re-spelled, the three differences recorded as known ones,
what changed in the harness, what the run measures, and what stays open.

Commits, in order, on top of `a292c4d`:

| Commit | Subject |
| --- | --- |
| `e5973f9` | feat(table): port ScrollView and the Table family to Tailwind |
| `ec950fe` | docs(table): show ScrollView and Table with the fork's own components |
| `6a827c2` | build(table): claim ScrollView and the Table family in the API surface |
| `6f7bf59` | test(table): port the ScrollView and Table suites |
| `52e102e` | fix(table): restore the reference content-box model on table sections and cells |
| `4081ce7` | test(visual): compare ScrollView and Table in a twelfth stage |

## 1. What was ported and the contract kept

`ScrollView` is rewritten as Tailwind source in `src/ScrollView/`, exported from
`src/ScrollView/index.ts`; the Table family is rewritten in `src/Table/`, exported from
`src/Table/index.ts`. Both barrels are re-exported from the package root (`src/index.ts`). The
seven runtime values are `ScrollView`, `Table`, `TableBody`, `TableDataCell`, `TableHead`,
`TableHeadCell` and `TableRow`; the seven types are `ScrollViewProps`, `TableProps`,
`TableBodyProps`, `TableDataCellProps`, `TableHeadProps`, `TableHeadCellProps` and `TableRowProps`.
`Table` re-exports its five subcomponents (`export *` from `TableBody`, `TableDataCell`,
`TableHead`, `TableHeadCell`, `TableRow`), so they are reachable from `src/Table/index.ts` and the
root without importing a component file directly. **`StyledScrollView` is not exported**; it is one
of the four absent replacements in the API inventory, and `ScrollView` with `className` (or the
shared `createInsetSurface()` helper) is the replacement owned by R95-26.

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `ScrollView` | `ScrollViewProps`: `children?`, `shadow?` (default `true`) & `React.HTMLAttributes<HTMLDivElement>` & `CommonStyledProps` | forwarded to the root outer `div` | `ScrollView` |
| `Table` | `TableProps`: `children?` & `React.TableHTMLAttributes<HTMLTableElement>` & `CommonStyledProps` | forwarded to the `<table>` element | `Table` |
| `TableBody` | `TableBodyProps`: `children?` & `React.HTMLAttributes<HTMLTableSectionElement>` & `CommonStyledProps` | forwarded to the `<tbody>` | `TableBody` |
| `TableDataCell` | `TableDataCellProps`: `children?` & `React.HTMLAttributes<HTMLTableCellElement>` & `CommonStyledProps` | forwarded to the `<td>` | `TableDataCell` |
| `TableHead` | `TableHeadProps`: `children?` & `React.HTMLAttributes<HTMLTableSectionElement>` & `CommonStyledProps` | forwarded to the `<thead>` | `TableHead` |
| `TableHeadCell` | `TableHeadCellProps`: `children?`, `disabled?` (default `false`), `sort?: 'asc' \| 'desc' \| null` & `React.TdHTMLAttributes<HTMLTableCellElement>` & `CommonStyledProps` | forwarded to the `<th>` | `TableHeadCell` |
| `TableRow` | `TableRowProps`: `children?` & `React.HTMLAttributes<HTMLTableRowElement>` | forwarded to the `<tr>` | `TableRow` |

- **Provenance.** The reference's `StyledScrollView` rendered two elements: the inset surface
  root and its inner content `div` carrying `createScrollbars()`. The fork keeps that two-element
  structure, with the root as the inset surface and the inner `div` as the consumer's scroll
  region. `Table`'s reference `Wrapper = styled(StyledScrollView)` with `box-shadow: none` shows
  why the fork's wrapper is a `div` carrying `createInsetSurface({ shadow: false })` and the
  `<table>` is the ref target rather than the wrapper.
- **`className` merges last** through `cn` on every root or element that accepts it; `style` and
  the remaining HTML attributes stay on the element the reference put them on. `Table`'s wrapper
  `div` is the surface only; the table's own `className`, `style`, ref and other props go to the
  `<table>`.
- **No new exported type or value was added.** The family moved out of the pending list in
  `scripts/component-status.json`, `scripts/api-surface.json` and the `tsconfig.json` excludes.

## 2. The scroll-region model

- **Two elements, two jobs.** The root is `createInsetSurface({ shadow })` (with
  `className` merged last); the inner `div` carries the scroll utilities
  `box-border h-full w-full p-[4px] overflow-auto` and `createScrollbars()`. The root keeps the
  inset frame; the inner `div` is what scrolls.
- **Accessibility props and `tabIndex` go to the inner scroll region.** The consumer's
  `tabIndex`, `role`, `aria-label`, `aria-labelledby` and `aria-describedby` are placed on the
  inner `div`, not the root; every other prop (including `title`, `style`, event handlers and
  `className`) stays on the root and is spread there. This is deliberate: the region that scrolls
  is the element assistive technology and keyboard users need to reach, and the reference's own
  `tabIndex` would otherwise sit on the outer non-scrolling `div`.
- **The region becomes focusable only when it actually overflows.** An effect measures
  `scrollHeight > clientHeight || scrollWidth > clientWidth` and sets
  `tabIndex={tabIndex ?? (overflowing ? 0 : undefined)}`: an explicit consumer `tabIndex` always
  wins, including `-1`; a non-overflowing region renders no `tabindex` at all. The effect runs on
  mount and whenever `children` change, and, where `ResizeObserver` exists, observes the region
  and re-measures on size changes. A region whose content grows or shrinks therefore gains or
  loses its tab stop without a remount.
- **`ScrollView` adds no default `role`.** It is a plain `div` unless the consumer supplies one;
  a labelled region still needs the consumer's `role` (for example `role="region"`).

## 3. The sort-header model

- **`aria-sort` and `aria-disabled` are preserved.** `sort="asc"` renders
  `aria-sort="ascending"`; `sort="desc"` renders `aria-sort="descending"`; `null` or absent renders
  no `aria-sort` attribute. `disabled` renders `aria-disabled="true"` and a non-disabled cell renders
  `aria-disabled="false"`, which is what the reference's `aria-disabled={disabled}` does.
- **A clickable sort header is keyboard operable.** A cell with `onClick` and not disabled
  defaults to `tabIndex={0}`; an explicit `tabIndex` always wins (including `-1`). With no
  `onClick`, or when disabled, no default `tabindex` is rendered.
- **`Enter` and `Space` activate through the cell's own click.** The cell's `onKeyDown` first
  calls the consumer's `onKeyDown`; if that called `preventDefault()`, activation stops there.
  Otherwise, for `Enter` or `' '` on an interactive cell, the handler prevents the default and
  calls `currentTarget.click()`, so the consumer's `onClick` runs exactly once with a real
  click event. Other keys are ignored, and modifier keys are left to the consumer.
- **A disabled cell never activates.** A disabled cell drops both the `onClick` and the
  `onTouchStart` handlers (the default `onTouchStart` is `noOp`) and renders no default tab stop,
  so clicking, touching or pressing Enter/Space does nothing. `disabled` also adds
  `table-head-cell-disabled` and `text-disabled`.
- **The cell's content is wrapped in a `div`.** The `<th>` renders `children` inside a `div`, as
  the reference does; the active rule shifts that `div` by `2px` and the bevel by `padding-top:
  2px`.

## 4. Implementation map

| Reference declaration | Fork spelling | Why |
| --- | --- | --- |
| `StyledScrollView` inset surface + inner content `div` with `createScrollbars()` | root `createInsetSurface({ shadow })`; inner `div` `box-border h-full w-full p-[4px] overflow-auto` + `createScrollbars()` | the helper owns the inset frame and its `::before` bevel; the inner utilities are the reference's content box (`box-border` matches the reference's `div` computation, and `p-[4px]` is its padding) |
| `Table`'s `Wrapper = styled(StyledScrollView)` with no shadow | `div` with `createInsetSurface({ shadow: false })` | same inset surface without `inset-surface-shadow` |
| `Table` base: `display: table`, `width: 100%`, `border-collapse: collapse`, `border-spacing: 0`, `font-size: 1rem` | `table w-full border-collapse border-spacing-0 text-[1rem]` | one utility per declaration; `table` is the display utility, and the reference's `font-size` is restored against the inherited value |
| `TableHead`, `TableBody`, `TableRow`, `TableHeadCell`, `TableDataCell` box model | `box-content` on all five elements | Chromium's UA stylesheet makes `table` `border-box` while the five inner table elements compute `content-box`; preflight sets `border-box` on everything, so the five inner elements would otherwise measure differently. This was a real computed-style parity bug found by the twelfth stage and fixed in `52e102e` |
| `TableBody`: canvas background, inset surface shadow variable, `overflow-y: auto`, row group display | `box-content bg-canvas table-row-group overflow-y-auto [box-shadow:var(--shadow-inset-surface)]` | the shadow is the documented `--shadow-inset-surface` variable; `table-row-group` is the explicit display |
| `TableHead`: `display: table-header-group` | `box-content table-header-group` | explicit display plus the shared content-box fix |
| `TableRow`: `height: 34px`, `line-height: 34px`, `vertical-align: middle`, `outline: none`, `color: canvasText`, hover background and inverted text | `box-content table-row h-[34px] leading-[34px] align-middle outline-none text-canvas-text hover:bg-hover-background hover:text-canvas-text-invert` | literals, because Tailwind scans source text for class names; the hover pair is the reference's `&:hover` |
| `TableDataCell`: `padding: 0 8px` | `box-content px-[8px]` | the horizontal padding is the reference's cell gutter |
| `TableHeadCell` base: `position: relative`, cell display, `padding: 0 8px`, inherited vertical alignment, material background and text, `cursor: default`, `user-select: none` | `relative box-content table-cell px-[8px] [vertical-align:inherit] bg-material cursor-default select-none text-material-text table-head-cell`, plus `text-disabled table-head-cell-disabled` when disabled | `table-head-cell` / `table-head-cell-disabled` are identity hooks for the bevel rules and paint nothing themselves; disabled swaps the text class |
| `TableHeadCell::before` bevel: `content: ''`, absolute fill, `box-sizing: border-box`, 2px solid bevel with the top/left edges removed, inset highlight and shadow layers; `:active` reverses the bevel colours, adds `padding-top: 2px` and shifts the inner `div` by `top: 2px`; disabled keeps the resting bevel | `.table-head-cell::before`, `.table-head-cell:not(.table-head-cell-disabled):active::before` and `.table-head-cell:not(.table-head-cell-disabled):active > div` in `src/TailwindTheme/components.css` | a pseudo-element cannot be a utility, and the nested active rules are descendant selectors; the rules live in `@layer components`, as the other bevel rules in that file do; no utility targets the pseudo-element or the child `div`, so the layer order does not conflict |

No component rule was moved into a new normalisation, and the shared `components.css` rules are the
same bevel spelling the earlier ports use.

## 5. Deliberate differences

Three of the nine table cases record a difference — DOM only, with `computed: []`, `a11y: false`,
`maxDiffRatio: 0` and `owner: 'R95-14'` — so the twelfth stage passes with **0 unexpected**
differences and **43** cases are recorded in total (R95-13: 9, R95-14: 3, R95-16: 3, R95-17: 6,
R95-18: 2, R95-21: 6, R95-22: 5, R95-24: 9).

| Case | Subject | Recorded path | Why it is accepted |
| --- | --- | --- | --- |
| `scroll-view`, `scroll-view-no-shadow` | the root `div` of `ScrollView` | `root.children[0].attrs.tabindex` | the fork makes the overflowing inner scroll region focusable (`tabindex=0`) so the element that actually scrolls is keyboard reachable; `react95@4.0.0` leaves that inner region unfocusable, and its consumer `tabIndex` would sit on the outer non-scrolling `div`. The reference's scroll content overflows in both cases, so the fork adds the stop |
| `table-head-cell-clickable` | the first `TableHeadCell` (`<th>`) | `root.attrs.tabindex` | the fork makes a clickable sort header keyboard operable (`tabindex="0"`, Enter/Space activation); `react95@4.0.0` attaches `onClick` to the `th` but sets no `tabindex`. `aria-sort` is identical on both sides |

**Nothing paints differently anywhere in the stage.** Every one of the three entries records
`maxDiffRatio: 0` — 0 differing pixels on all four pixel themes — and `computed: []` — 0 differing
computed keys across all 59 themes. All three record `a11y: false`: the accessibility snapshot
does not differ. **Six of the nine table cases are at parity on every surface:** `scroll-view-fit`,
`table-default`, `table-row`, `table-head-cell`, `table-head-cell-desc` and
`table-head-cell-disabled`. The content-box fix in `52e102e` was required to get there: before it,
the stage measured the five inner table elements as `border-box` on the fork against the
reference's `content-box`.

## 6. Specs, stories and API

- **Suites.** The seven inherited suites were rewritten as Vitest suites in `6f7bf59` and moved
  from `pendingSuites` to `portedSuites` in `test/suites.ts`: **7 suites, 44 tests** —
  `ScrollView` 13; `Table` 6, `TableBody` 3, `TableDataCell` 3, `TableHead` 2, `TableHeadCell` 14,
  `TableRow` 3. They cover the surface classes, forwarded refs, `className`/`style`, the scroll
  region's class list, accessibility-attribute placement and overflow-driven `tabindex` (including
  explicit `tabIndex` winning), `aria-sort`/`aria-disabled`, disabled click and keyboard silence,
  clickable-header `tabIndex`, Enter/Space activation, consumer `onKeyDown` `preventDefault()`,
  ignored keys, and the content-box classes.
- **Stories.** Both stories (`ec950fe`) now import the fork's own `ScrollView`, `Table` family and
  `Window` components instead of the published package; their `styled.div` decorators became an
  inline-styled `Wrapper`. Titles, story names and markup are unchanged. Storybook discovery grows
  to **5 story ids**: `layout-frame--default`, `controls-button--default`,
  `controls-button--raised`, `layout-scrollview--default` and `controls-table--default`, with
  `ScrollView.stories.tsx` and `Table.stories.tsx` added to `.storybook/main.ts`.
  `Button.unported.stories.tsx` still cannot return on this base: it imports `Toolbar` (R95-12)
  and `Separator` (R95-11), both unmerged here.
- **API surface.** `6a827c2` moved the seven values and seven types from pending to supported in
  `scripts/api-surface.json`. `npm run check:api` reports `Supported: 31 values, 40 types` and
  `Pending: 50 names (26 values, 24 types)`. `StyledScrollView` stays an absent replacement with
  `ScrollView` as its 1.0 replacement. `scripts/check-consumer.mjs` renders `ScrollView` and the
  full `Table` family in its SSR check on both entries and prints
  `PASS cjs rendered ScrollView and Table` and `PASS esm rendered ScrollView and Table`.

## 7. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Twelfth stage | `STAGES` appends `table`; `casesFor('table')` selects the nine new cases | `layout.mjs` is untouched, so the stage is another 4x5 grid in the same twelve-stage layout; every committed baseline for the eleven earlier stages still applies |
| Case shapes | `scrollViewCase` carries `props`, `lines` and `wide`; `tableCase` carries `subject` (`table`, `row` or `headcell`), `subjectIndex`, `head` and `rows`; both stamp `stage: 'table'`, `component` (`scrollview`/`table`) and `owner: 'R95-14'` | the shapes are data, not a second renderer: both fixtures consume the same fields |
| Both fixtures render the same data | `test/visual/fork/main.jsx` and `test/visual/reference/main.jsx` build the same ScrollView lines and Table head/rows from the case fields and mark `data-subject` through the spread props (the ScrollView's outer `div`, the `table`, the first body `tr`, or the `th` at `subjectIndex`) | a case cannot describe a different component to each side; only the library import differs |
| Per-case owner | the nine table cases carry `owner: 'R95-14'`; everything else keeps its owner or falls back to `DEFAULT_OWNER` | a difference in a table or ScrollView case cannot be recorded against the task that owned the comparison |
| Three exception entries | `exceptions.json` gains the three DOM-only entries described in section 5; the 40 prior entries stay byte-identical | the recorded paths are the three deliberate keyboard changes only; computed, pixels and accessibility remain unrecorded and therefore enforced at parity |

No normalisation was added or widened. `layout.mjs` is untouched. The self-test logic is
unchanged except for the stage-count wording in the A3 comment; it reports **18 PASS / 0 FAIL**
and now covers **512** cell images (128 cases x 4 pixel themes), **48** stage images (4 pixel
themes x 12 stages) and **7552** probe records (128 cases x 59 comparison themes).

The nine cases:

| Case | Subject | Props / data |
| --- | --- | --- |
| `scroll-view` | the root `div` | `style: { width: '168px', height: '88px' }`, 8 overflowing lines, wide |
| `scroll-view-no-shadow` | the root `div` | `shadow: false`, `style: { width: '168px', height: '88px' }`, 8 overflowing lines, wide |
| `scroll-view-fit` | the root `div` | `style: { width: '168px' }`, 1 line, not wide — does not overflow |
| `table-default` | the `<table>` | `TABLE_HEAD` (`Type`, `Name`, disabled `Level`) and `TABLE_ROWS` (`Grass/Bulbasaur/64`, `Fire/Charizard/209`) |
| `table-row` | the first body `<tr>` | the same default table |
| `table-head-cell` | first `<th>` | head `Type` with `sort: 'asc'`, `Name`, disabled `Level` |
| `table-head-cell-desc` | first `<th>` | head `Type` with `sort: 'desc'`, `Name`, disabled `Level` |
| `table-head-cell-disabled` | the third `<th>` | default head, disabled `Level` cell |
| `table-head-cell-clickable` | first `<th>` | head `Type` with `sort: 'asc'` and `interactive: true` (`onClick`), `Name`, disabled `Level` |

`--record` wrote four new reference images,
`test/visual/baselines/reference/<theme>/table.png` (original, blackAndWhite, blue, candy), so the
committed set is **48** stage images (4 pixel themes x 12 stages). Note that `--record` rewrites
`exceptions.json` from the current fork and regenerates justifications, so after a recording run
the committed entries must be restored to keep the written justifications; that is why
`exceptions.json` keeps the **40** prior justifications verbatim and gained only the three R95-14
entries (30 added lines, none removed). `test/visual/README.md` was updated with the twelfth
stage's counts, its three exception rows and the table paragraph.

## 8. Verification

Every command below exited 0 on the branch head `4081ce7` on this tree before this record's
commit. The figures were measured on that tree; this record and the overview it updates add to the
measured diff but change no source.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean, exit 0 (`oxlint src`) |
| `npm run typescript` | clean, exit 0; 67 `src` files in the program |
| `npm test` | 28 files, 464 tests; the seven new suites are `ScrollView` 13, `Table` 6, `TableBody` 3, `TableDataCell` 3, `TableHead` 2, `TableHeadCell` 14, `TableRow` 3 (44 total) |
| `npm run build` | `dist/index.mjs` 256.19 kB (gzip 53.56), `dist/index.cjs` 157.38 kB (gzip 42.14), `dist/index.css` 121.30 kB (gzip 30.96); **66** `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 31 values, 40 types`, `Pending: 50 names (26 values, 24 types)` |
| `npm run check:package` | PASS, `Consumer types: OK` |
| `npm run check:consumer` | PASS for `cjs` and `esm`, including `PASS cjs rendered ScrollView and Table` and `PASS esm rendered ScrollView and Table` |
| `npm run check:migration` | `Progress: 15/28 families migrated`; `Stories (reported separately): 29 files, 12 mention styled-components`; `Specs (reported separately): 39 files, 0 mention styled-components`; `Compiler scope: in sync (67 src files covered)`; `Leakage check PASSED` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| visual check (read from `test/visual/.out/report.md`) | 128 cases, 12 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19; 0 differing computed keys across 0 cases, 176 DOM paths across 40 cases, 11 accessibility cases, 2 of 128 pixel cases; `unexpected: 0`; `resolved: 0`; `known differences: 43 cases recorded (R95-13: 9, R95-14: 3, R95-16: 3, R95-17: 6, R95-18: 2, R95-21: 6, R95-22: 5, R95-24: 9)`; 48 reference images compared at 0.00% drift |
| visual self-test | 18 PASS / 0 FAIL; 512 cell PNGs, 48 stage images, 7552 probe records |
| `build-storybook` | success; 5 story ids: `layout-frame--default`, `controls-button--default`, `controls-button--raised`, `layout-scrollview--default`, `controls-table--default` |

The measured task diff before this record was **35 files, +844/−231**
(`git diff --stat a292c4d..4081ce7`): the ScrollView and Table components and barrels, the root
export, the two stories and `.storybook/main.ts`, the suites and `test/suites.ts`, the table rules
in `components.css`, the API manifest and consumer fixture, `component-status.json`, `tsconfig.json`,
and the twelfth stage with its README, exception entries and four reference images. This record
and the overview it corrects add to that number.

The port moved both families out of the pending list: **14** implementation `.ts`/`.tsx` files
still import `styled-components`. `check:migration` decides by substring, so any occurrence counts;
this port's components, specs and stories mention styled-components zero times.

## 9. Open and follow-ups

- **`Button.unported.stories.tsx` stays parked on this base.** It imports `Toolbar` (R95-12) and
  `Separator` (R95-11), both unmerged here, so ScrollView alone is not enough to restore it.
- **The branch is committed, not pushed or merged, and rebasing is the lead's job.** On a base
  that includes R95-12 and R95-11 this stage becomes the thirteenth, and the visual counts and
  `test/visual/README.md` need re-recording at rebase time.
- **`ScrollView` adds no default `role`.** A labelled scroll region still needs the consumer's
  `role` (for example `role="region"` beside `aria-label`).
- **`StyledScrollView` and the `createInsetSurface()` export belong to R95-26.** The port exports
  no `StyledScrollView`; the replacement documented in the API inventory is `ScrollView` with
  `className`, and whether `createInsetSurface()` becomes a root export is R95-26's decision.
- **`TableHeadCell`'s `sort` and `disabled` props remain the consumer's state.** The cell renders
  the attributes and the activation handlers; it does not manage sort state itself, matching the
  reference's contract.
