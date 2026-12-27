# R95-44 Dense table — decision record

Date 2026-12-27. Task R95-44 (parent R95-41). Adds a dense, data-grid mode to
the existing `Table` family (dense rows, selectable/selected rows, numeric and
sort-arrow cells, sticky header, and a Table-owned scroll region with native or
drawn scrollbars). Every addition is additive and opt-in: the default variant
output stays byte-identical, so `check:visual` is unchanged and no intentional
difference from the reference is recorded. This record pins the names, defaults,
exports and rationale before any code exists.

## 1. Why

Today `Table` renders an `inset-surface` wrapper div around a `table` with
`box-content table-row h-[34px] leading-[34px]` rows, no dense layout, no
scroll region, and a `TableHeadCell` that only carries `aria-sort` without a
visible arrow. Large data tables need 24px rows, fixed layout with ellipsis,
numeric alignment, selectable rows, a sticky header, and an internal scroll
region (native or drawn) that does not force the scrollbar into column
misalignment. The mode is selected per `Table` and the subcomponents read it
through an internal context, so standalone subcomponents keep today's output.

## 2. Public API

New root exports: the value constant `TABLE_DENSE_ROW_HEIGHT = 24` (number, px),
exported from the `Table` barrel (`src/Table/index.ts`, re-exported by
`src/index.ts`). No other new root export names.

### 2.1 `TableProps`

```ts
type TableProps = {
  children?: React.ReactNode;
  dense?: boolean; // default false
  stickyHeader?: boolean; // default false
  scrollbars?: 'none' | 'native' | 'drawn'; // default 'none'
  scrollRef?: React.Ref<HTMLDivElement>; // ref to the scroll region
} & React.TableHTMLAttributes<HTMLTableElement> &
  CommonStyledProps;
```

- `dense` defaults to `false`; when true the table takes the dense classes
  described in section 3.
- `stickyHeader` defaults to `false`; when true `TableHeadCell` becomes
  `sticky top-0 z-[1]`.
- `scrollbars` defaults to `'none'`; `'none'` is the current single-div
  wrapper with no scroll region, `'native'` adds a native overflow-auto scroll
  div, `'drawn'` adds the same scroll div plus `<Scrollbars />`.
- `scrollRef` is forwarded to the scroll region element when `scrollbars` is not
  `'none'`; with the default `'none'` no scroll region exists and it is not
  attached.
- Existing `onScroll` is placed on the scroll region instead of the `table` when
  `scrollbars` is not `'none'`. In default (`'none'`) mode it stays on the
  `table` exactly as before, so the DOM attributes of the default render do not
  change.
- `Table` keeps its `forwardRef` to the `<table>` element in every mode.

### 2.2 `TableRowProps`

```ts
type TableRowProps = {
  children?: React.ReactNode;
  selectable?: boolean; // default false
  selected?: boolean; // default false
} & React.HTMLAttributes<HTMLTableRowElement>;
```

- Dense rows have no hover/highlight classes by default (unlike the default
  row's always-on `hover:bg-hover-background hover:text-canvas-text-invert`).
- `selectable` adds the hover highlight (`hover:bg-hover-background
  hover:text-canvas-text-invert`) to a dense row, and, together with an
  `onClick`, defaults `tabIndex` to `0` and activates on Enter/Space — the same
  model as `TableHeadCell`: an explicit `tabIndex` wins, and a consumer
  `onKeyDown` calling `preventDefault()` is respected.
- `selected` adds `bg-header-background text-header-text`.
- Default (non-dense) rows keep their existing hover always; `selectable` and
  `selected` only add their classes in a dense table.

### 2.3 `TableHeadCellProps`

```ts
type TableHeadCellProps = {
  children?: React.ReactNode;
  disabled?: boolean;
  sort?: 'asc' | 'desc' | null;
  numeric?: boolean; // default false
} & React.TdHTMLAttributes<HTMLTableCellElement> &
  CommonStyledProps;
```

- `numeric` defaults to `false`; in a dense table it right-aligns the cell's
  inner flex row (`justify-end`).
- `sort` keeps its existing `'asc' | 'desc' | null` type and `aria-sort` state.
  In a dense `Table` the cell draws its own arrow (`▲` for asc, `▼` for desc)
  in an `aria-hidden="true"` span after the label, so the visible label text
  remains the accessible name and `aria-sort` stays the state. In the default
  variant the output stays exactly as today (no arrow).

### 2.4 `TableDataCellProps`

```ts
type TableDataCellProps = {
  children?: React.ReactNode;
  numeric?: boolean; // default false
} & React.HTMLAttributes<HTMLTableCellElement> &
  CommonStyledProps;
```

- `numeric` defaults to `false`; in a dense table it adds right alignment and
  `tabular-nums`.

## 3. Dense look

When `dense` is true:

- `Table` adds `table-fixed` and `text-[12px]` to the `table` classes (its
  `text-[1rem]` stays for the default variant).
- Dense rows are `TABLE_DENSE_ROW_HEIGHT` px high: both height and line-height
  come from that constant through inline style, so it is the single source of
  truth.
- Dense data cells add `px-[6px] whitespace-nowrap overflow-hidden
  text-ellipsis`.
- Dense header cells add `px-[6px] text-left whitespace-nowrap`; their inner
  div becomes `flex min-w-0 items-center gap-[4px]`, with `justify-end` added
  for `numeric`. The label sits in a `min-w-0 truncate` span, and the sort
  arrow (when `sort` is set) follows it in the `aria-hidden="true"` span. The
  existing `.table-head-cell` bevel is retained, plus a `focus-visible` dotted
  1px outline in `border-darkest` at `-5px` offset.
- No CSS additions (`src/TailwindTheme` / `styles.css` sources) are planned
  unless measurement shows a need; the raw and gzipped `dist/styles.css` sizes
  are measured before and after in the final record. The lead pre-approved
  raising the size limit to 13 kB only if needed.

## 4. Sticky header and scroll region

- `stickyHeader` makes `TableHeadCell` `sticky top-0 z-[1]`.
- When `scrollbars !== 'none'`, `Table` renders the inset-surface wrapper as a
  flex column filling its parent (`flex h-full min-h-0 min-w-0 flex-auto
  flex-col`, like `TabFrame`), with an inner scroll div
  (`h-full w-full overflow-auto` + `createScrollbars()`) holding the table.
  `'drawn'` renders `<Scrollbars target={internalScrollRef} style={{ inset: 2 }} />`.
- The inner scroll div gets `tabIndex={0}` only when it overflows (the same
  overflow-driven model as `ScrollView`), driven by measuring the scroll
  region.
- The header and body stay one `table`, so columns align with native, drawn or
  no scrollbar (no split header/body table and no spacer column).

## 5. Internal context

`TableContext` is an internal React context carrying `{ dense: boolean;
stickyHeader: boolean }` with defaults `{ dense: false, stickyHeader: false }`.
It is not exported. `TableRow`, `TableHeadCell` and `TableDataCell` read it, so
standalone subcomponents (rendered outside a dense `Table`) keep today's
output exactly.

## 6. Stories

`src/Table/Table.stories.tsx` keeps the existing default story and adds:

- a dense table with 10 rows;
- a dense table with 5,000 rows virtualized in story code using
  `TABLE_DENSE_ROW_HEIGHT` to compute the visible window and row positions;
- a dense table with no rows;
- a dense table with very long texts (ellipsis and fixed layout);
- sticky header and each `scrollbars` mode (`native`, `drawn`), with numeric,
  sortable and selectable/selected rows exercised.

`build-storybook` validates them.

## 7. Tests

- jsdom specs in `src/Table/*.spec.tsx` for dense classes, `selectable` hover
  and keyboard activation, `selected` classes, `numeric` on data and head
  cells, the sort arrow and `aria-sort`, accessible names (label text stays
  the name, arrow is `aria-hidden`), the `scrollRef`/scroll region and the
  `onScroll` placement, and `TABLE_DENSE_ROW_HEIGHT`.
- New browser harness `test/table/` (same static Vite fixture pattern as
  `test/tabs/`) run in Chromium and Firefox for column alignment with/without
  scrollbar (native and drawn), sticky header, row height (`24px`), long-text
  ellipsis, and numeric alignment.

## 8. API, README and CI plumbing

- `scripts/api-surface.json`: `TABLE_DENSE_ROW_HEIGHT` added as a supported
  and addition value; the `TableProps`, `TableRowProps`, `TableHeadCellProps`
  and `TableDataCellProps` additions are recorded, lists kept sorted.
- `scripts/check-consumer.mjs`: asserts `TABLE_DENSE_ROW_HEIGHT === 24` and
  renders a dense `Table` with `scrollbars='native'` (no `scrollRef` in that
  fixture), asserting `table-fixed`, `sticky`, `overflow-auto`,
  `custom-scrollbar`, `aria-sort="ascending"`, `tabular-nums` and `▲` in the
  rendered HTML.
- `README.md`: `## Table` section documents the dense props, the constant and
  the scroll region; `## Development` lists `check:table`.
- `package.json`: `check:table` script. `.github/workflows/ci.yml` adds a
  `Check Table layout in a browser` step running `npm run check:table` in the
  `visual` job after `check:layout` (Firefox is already installed earlier in
  that job; no new install step).

## 9. Measured stylesheet cost

Measured on `dist/styles.css` with no changes to `src/TailwindTheme/` CSS
sources:

| build | raw | gzip (zlib `gzipSync` default) | gzip level 9 |
| --- | --- | --- | --- |
| baseline (before R95-44) | 64661 | 11628 | 11592 |
| after R95-44 | 65733 | 11844 | 11809 |
| delta | +1072 | +216 | +217 |

`npm run size` reports `styles.css` at 11.81 kB of the 12 kB limit. The limit
was NOT raised: the pre-approved 13 kB raise was not needed.

## 10. Verification

Final coordinator verification, every command exiting 0:

- `npm run build`; `npm run lint`; `npm run typescript`.
- `npm test` — 46 files, 833 tests (+34 new tests in existing Table specs).
- `npm run check:themes` (60 themes).
- `npm run size` — `styles.css` 11.81 kB / 12 kB; all 6 entries pass.
- `npm run check:tree-shaking` — Button-only 31243 B raw / 9908 B gzip.
- `npm run check:publint` — one existing `engines.node` suggestion, no errors.
- `npm run check:attw`; `npm run check:api` — Supported 64 values, 72 types;
  Additions 30 names = 10 values, 20 types; Pending 0.
- `npm run check:package`; `npm run check:consumer` — includes cjs/esm
  `rendered dense Table`.
- `npm run check:migration` — 32/32 families; 33 stories / 45 specs with 0
  styled-components mentions; compiler 182 src files; leakage PASSED.
- `npm run check:theme` (19 assertions).
- `npm run check:tabs` (36 Chromium, 35 Firefox);
  `npm run check:layout` (77 Chromium, 77 Firefox);
  `npm run check:table` (84 Chromium, 83 Firefox; artifact dir `test/table/.out/`).
- `npm run build-storybook` — success; 4 new stories under Controls/Table:
  dense, dense virtualized, dense no rows, dense very long texts.
- `npm run check:visual` — 179 cases, 17 stages, 59 themes; unexpected 0, known
  differences 81 unchanged; PASS; report `test/visual/.out/report.json`,
  `test/visual/.out/report.md`.
- `npm run check:visual:self-test` — 18 PASS, 0 FAIL;
  `test/visual/.out/self-test/self-test.json`.

## 11. Out of scope

- Sorting state, selection state/value and row virtualization as library APIs:
  the story demonstrates virtualization; sorting and selection remain
  consumer-owned through the existing props and callbacks.
- No change to the default `Table`/`TableRow`/`TableHeadCell`/
  `TableDataCell` output; no CSS additions unless the measurement in section 9
  shows a need.
- Measurement in section 9 showed no size-limit raise was needed (11.81 kB of
  the 12 kB limit), so the limit stays at 12 kB.
