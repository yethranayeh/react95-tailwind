# R95-25 DatePicker — decision record

Date 2026-12-16. Task R95-25. The yardstick is the R95-8 harness, now at 166 cases (16 stages:
14 Frame, 18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip, 9 Slider,
9 TreeView, 11 Primitives, 9 Toolbar and AppBar, 9 Table and ScrollView, 14 Inputs and 4
DatePicker) over 59 themes, of which 4 are captured as pixels. This record says what was ported
and the contract it keeps, how invalid dates and state coherence are handled, what the
accessibility and locale contract is, why the calendar is implemented by hand rather than with
the UI SDK, how the fork spells the reference, what the sixteenth stage found, what the run
measures, and what stays open.

Commits, in order:

| Commit | Subject |
| --- | --- |
| `a85ed6f` | feat(datepicker): port the family to Tailwind |
| `c030f1d` | build(api): claim DatePicker in the surface |
| `0be357d` | test(visual): compare DatePicker in a sixteenth stage |
| `f98e43a` | docs(datepicker): show DatePicker with the fork's own components |
| `df4a6ab` | test(datepicker): port the DatePicker suite |

## 1. What was ported and the contract kept

`DatePicker__UNSTABLE` is rewritten as Tailwind source in `src/DatePicker/DatePicker.tsx` with
no styled-components, gains `src/DatePicker/index.ts`, and is re-exported from the package root
(`a85ed6f`). `scripts/component-status.json` moves `DatePicker` to migrated and the `tsconfig`
handle for the family is removed. The public surface is the reference's, not a redesign:

| Name | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `DatePicker__UNSTABLE` | `className`, `date`, `onAccept?: (chosenDate: string) => void`, `onCancel?: React.MouseEventHandler<HTMLButtonElement>`, `shadow` (default `true`) | forwarded to the `Window` root (`forwardRef<HTMLDivElement>`) | `DatePicker` |
| `DatePickerProps` | the same five fields | — | — |

- **Composition is the reference's.** The root is an inline `Window` (`margin: 20`), with a
  `WindowHeader` containing the `📆` emoji span and the text `Date`, and a `WindowContent`
  containing, in order: a `Toolbar` (`noPadding`, `justify-content: space-between`) with the month
  `Select` (`width={128}`, `menuMaxHeight={200}`) and the year `NumberInput` (`width={100}`); a
  `ScrollView` (`w-[234px] my-4 bg-canvas`) holding the calendar; and a second `Toolbar` with the
  full-width `Cancel` and `OK` `Button`s. `Cancel` is disabled without `onCancel`; `OK` is
  disabled without `onAccept` (its click is then `undefined`).
- **`onAccept` emits date-only `YYYY-MM-DD`.** The accepted value is rebuilt from the component
  state via `formatISODate`, never from a stale input string.
- **`date` is a mount-time ISO initializer.** It is read once in the `useState` initializer (the
  default is `new Date().toISOString()`); later prop changes do not reset the selection.
- **There is no dialog.** The reference renders a plain `Window`, so there is no focus trap, no
  Escape dismissal and no modal semantics; the component does not add any.
- **No stable `DatePicker` alias was added** (`c030f1d`). The public name stays
  `DatePicker__UNSTABLE`; R95-25 leaves stable graduation as a separate decision (section 8).
- **The suite was ported to plain Vitest and Testing Library (`df4a6ab`).** `DatePicker.spec.tsx`
  holds 32 `it` blocks (30 plain plus two `it.each` tables) expanding to 38 tests; the new spec
  was added directly to `portedSuites` in `test/suites.ts` (no DatePicker spec existed on disk
  before this task), and `test/suite-inventory.spec.ts` moved its `SPEC_COUNT` to 40.
- **The story uses the fork's components (`f98e43a`).** `DatePicker.stories.tsx` imports
  `DatePicker__UNSTABLE` from `./DatePicker` instead of the published package and
  styled-components; `.storybook/main.ts` registers the file under the title
  `DatePicker__UNSTABLE`, producing the story id `datepicker-unstable--default`.
- **The surface commit (`c030f1d`) claimed the family.** `scripts/api-surface.json` moves
  `DatePicker__UNSTABLE` and `DatePickerProps` from pending to supported; the R95-25 pending
  entry disappears. `scripts/check-consumer.mjs` renders the component in both `esm` and `cjs`
  and type-checks `DatePickerProps`.

## 2. Invalid dates and state coherence

**Strict initial-date parsing.** `parseInitialDate` checks the leading ISO prefix with
`/^(\d{4})-(\d{2})-(\d{2})(?=$|[T ])/` before anything reaches `Date.parse`. The year must be
`0001`–`9999`, the month `01`–`12`, and the day `1..daysInMonth`, where `daysInMonth` uses pure
Gregorian leap math (`year % 4 === 0 && year % 100 !== 0 || year % 400 === 0`). A non-match, an
invalid calendar date, or a `NaN` `Date.parse` throws a `RangeError` whose message names the input
and the reason. This deliberately rejects `2023-02-31` (V8's `Date.parse` would roll it to March
3), `2023-02-29`, `2023-13-01`, `2023-1-1` and garbage. Once the prefix validates, the timestamp
`Date.parse(input)` returns is converted to its UTC year, month and day, exactly as the
reference's `new Date(date)` handling does.

**State is one object: `{ year, month, day, focusedDay }`.** Month and year changes clamp the
`day` — and `focusedDay` — in state to the target month's last day *before render*, so the
displayed grid, the selected cell and the accepted value always agree: Jan 31 selecting February
becomes Feb 28; `2024-02-29` changing the year to 2023 gives 2023-02-28; Mar 31 selecting April
gives Apr 30. `formatISODate` re-validates the triplet as a programming-error guard before
emitting. Year updates from `NumberInput` are ignored unless the value is an integer in
`1..9999` (a cleared field hands back `NaN`).

## 3. Interaction, keyboard and locale

- **ARIA grid.** The calendar is `role="grid"` with an `aria-label` formatted as the localized
  month and year; inside it a `role="row"` header with seven `role="columnheader"` weekday
  labels and a `role="rowgroup"` containing six `role="row"` weeks of seven `role="gridcell"`
  cells (42 cells). In-month cells carry `aria-selected="true"` on the chosen day, a localized
  full date `aria-label`, `tabIndex={0}` only on the focused day (a single roving tab stop) and
  `-1` on the others; blank cells are `aria-disabled="true"`.
- **Keyboard.** ArrowLeft/ArrowRight move ±1 day, ArrowUp/ArrowDown ±7, Home/End to the week's
  Sunday/Saturday, PageUp/PageDown the previous/next month, Shift+PageUp/PageDown the
  previous/next year; day movement clamps to the month length and the target month/year clamps
  the selected day. Enter or Space selects the focused day. Moves record the target day in a ref
  and a `useLayoutEffect` moves real DOM focus to `[data-day="..."]`.
- **No Escape or dismissal** because there is no dialog (section 1).
- **Locale.** `resolveLocale` reads `document.documentElement.lang` when non-empty and otherwise
  falls back to `en-US`. `Intl.DateTimeFormat` with `timeZone: 'UTC'` produces the narrow
  weekday headers, the grid label and the per-day labels. The month `Select` keeps the
  reference's English list, and there is no new `locale` prop. Week start stays Sunday-first.

## 4. The UI SDK decision

R95-7 adopted `@ui-sdk/core` as the interaction dependency for positioning, and the DatePicker
inherits that through its composed `Select`. The SDK ships no React Calendar renderer: its
Calendar and DatePicker entries are headless primitives, and `@ui-sdk/react` is not a dependency
of the fork. Its DatePicker owns its own input, popup and ISO model, so it cannot preserve this
inline `Window` composition or the reference's visual tree. The port therefore implements the
single-date grid by hand, following R95-25's "otherwise" branch. The SDK is not used for the
calendar.

## 5. Implementation map

| Part | What it paints | Where |
| --- | --- | --- |
| Root | `Window` with `ref`, `shadow`, `className` and `style={{ margin: 20 }}` | `DatePicker.tsx` |
| Header / content | `WindowHeader` with the `📆` span (`role="img"`, `aria-label="📆"`) and `Date`, then `WindowContent` | `DatePicker.tsx` |
| Month / year toolbar | `Toolbar noPadding style={{ justifyContent: 'space-between' }}` with `Select` (`options={months}`, `value={month}`, `onChange`, `width={128}`, `menuMaxHeight={200}`) and `NumberInput` (`value={year}`, `onChange`, `width={100}`) | `DatePicker.tsx` |
| Calendar frame | `ScrollView className='w-[234px] my-4 bg-canvas'` | `DatePicker.tsx` |
| Grid | `role="grid"` `div` with `className='contents'` around a `flex` header row (`bg-material-dark text-[#dfe0e3]`) and a `role="rowgroup"` `flex flex-wrap` body; each `role="row"` week uses `className='contents'` | `DatePicker.tsx` |
| Day cell | `dateItemClasses` = `text-center h-[1.5em] leading-[1.5em] w-[14.28%]`, plus `focus-visible:focus-outline` on in-month cells; the visible number is an `aria-hidden` `span` that is selected (`bg-hover-background text-canvas-text-invert`) or hoverable (`text-canvas-text hover:border-2 hover:border-dashed hover:border-material-dark`) with `cursor-pointer` | `DatePicker.tsx` |
| Action toolbar | `Toolbar noPadding style={{ justifyContent: 'space-between' }}` with two `fullWidth` `Button`s, `Cancel` wired to `onCancel` and `OK` to `handleAccept` | `DatePicker.tsx` |

The grid wrappers use `display: contents` (the `contents` class) on the grid `div` and on each
row, so the six week rows participate directly in the `rowgroup`'s `flex flex-wrap` layout. The
reference's flex layout and pixels are therefore unchanged despite the extra semantic wrappers.
The reference's transient styled props are gone; `className`, `shadow`, `date`, `onAccept` and
`onCancel` are the only props.

## 6. What the sixteenth stage found

`0be357d` appends the `datepicker` stage to `test/visual/cases.mjs` (four cases, `owner: 'R95-25'`)
and renders the component in both fixtures. A `datepickerCase` helper carries `stage`,
`owner: 'R95-25'`, `props`, `callbacks` and `scale` (default `0.28`). The DatePicker is a whole
`Window` (~278x409 px), so both sides scale it by `0.28` inside the 200x120 cell; the scale is
identical on both sides and only makes the full window fit. The stage adds four reference images,
one `datepicker.png` per pixel theme (`original`, `blackAndWhite`, `blue`, `candy`), bringing the
committed set to **64** reference images (4 pixel themes x 16 stages). `exceptions.json` goes from
64 to **68** entries; R95-25 owns 4. The four cases:

| Case | `date` | Other props | Difference |
| --- | --- | --- | --- |
| `datepicker-default` | `2026-10-16T00:00:00.000Z` | both callbacks passed | DOM and accessibility only, 33 paths |
| `datepicker-no-callbacks` | `2026-10-16T00:00:00.000Z` | no `onAccept`/`onCancel`, so both buttons disabled | the same 33 paths |
| `datepicker-no-shadow` | `2026-10-16T00:00:00.000Z` | `shadow: false` | the same 33 paths |
| `datepicker-leap` | `2024-02-29T00:00:00.000Z` | both callbacks passed | the same 33 paths, February's leap-day row |

Each case records **0 computed differences across the 59 themes, 0 pixels on all four pixel
themes, 33 DOM paths and a differing accessibility snapshot**. The 33 paths are the ARIA grid
the fork adds (`role="grid"` with its localized label, `row`/`rowgroup` wrappers, seven
`columnheader`s, 42 `gridcell`s, `aria-selected`, the roving `tabindex` and localized
`aria-label`s) against the reference's flat flex list of day divs. Four of the 33 paths are
inherited from the embedded controls rather than the calendar: the month `Select` trigger's
deliberate `tabindex` removal and `type="button"` decoration (R95-17) and the year `NumberInput`'s
two stepper `aria-label`s (R95-19). The other 29 are the grid wrappers, roles, labels and
`tabindex`. Every case is recorded with `owner: 'R95-25'`, `computed: []` and `maxDiffRatio: 0` in
`test/visual/baselines/exceptions.json`; `test/visual/README.md` records the sixteenth stage, its
counts and the four rows.

## 7. Verification

Run on this tree at `df4a6ab` (branch `r95-25-datepicker`, from master `2fd0b7d`), in order;
every command exited 0. This record and the overview and inventory it updates change no source.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean (0) |
| `npm run typescript` | clean (0) |
| `npm test` | 39 files, 627 tests |
| `npm run build` | `dist/index.mjs` 216.94 kB (gzip 55.47), `dist/index.cjs` 176.89 kB (gzip 50.56), `dist/index.css` 125.71 kB (gzip 31.66); 102 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 55 values, 62 types`, `Additions: 17 names (4 values, 13 types)`, `Replacements: 4 absent`, `Pending: 6 names (3 values, 3 types)` (R95-23 2/2, R95-26 1/1), PASS and self-test |
| `npm run check:package` | PASS, `Consumer types: OK` |
| `npm run check:consumer` | PASS, including `PASS cjs rendered DatePicker`, `PASS esm rendered DatePicker` and `Consumer smoke test PASSED` |
| `npm run check:migration` | `Progress: 26/28 families migrated`; `Stories (reported separately): 29 files, 2 mention styled-components`; `Specs (reported separately): 40 files, 0 mention styled-components`; `Compiler scope: in sync (103 src files covered)`; `Leakage check PASSED.` |
| `npm run check:themes` | 60 themes up to date |
| `npm run check:theme` | 19 assertions |
| `npm run check:visual` | `VISUAL: 166 cases, 16 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19`; computed 0 across 0; DOM 347 paths across 64 cases; a11y 35 cases; pixels 5 of 166; unexpected 0; resolved 0; known 68 (R95-11: 3, R95-12: 4, R95-13: 9, R95-14: 3, R95-16: 3, R95-17: 6, R95-18: 2, R95-19: 14, R95-21: 6, R95-22: 5, R95-24: 9, R95-25: 4); within floor 0; PASS |
| `npm run check:visual:self-test` | 18 PASS, 0 FAIL |
| `npm run build-storybook` | success; `storybook-static/index.json` 44 entries, new `datepicker-unstable--default` |

The port moved the last complex family out of the pending list: **3** implementation
`.ts`/`.tsx` files still import `styled-components` (`Counter.tsx`, `Digit.tsx`,
`ProgressBar.tsx`), and two pending families remain (`Counter`, `ProgressBar`).

## 8. Open and follow-ups

- **No stable `DatePicker` alias.** The port keeps the published name `DatePicker__UNSTABLE`;
  whether a stable `DatePicker` should be added is a separate decision, cited by R95-25 and
  R95-9. No alias is exported today.
- **Controlled `NumberInput` typing is an inherited limitation.** The year field is a controlled
  `NumberInput`, and controlled typed edits do not commit in this fork or in the reference — only
  the steppers call `onChange`. The DatePicker's year changes are therefore exercised through the
  steppers. This is the R95-19 contract, not a regression; see
  `tasks/decisions/R95-19-number-color-input.md`.
- **Locale is limited to labels.** The month `Select` keeps its English month names and the grid
  stays Sunday-first; there is no `locale` prop and no week-start option.
- **The visual cases are scaled to 0.28.** The full window is larger than the 200x120 harness
  cell, so the DatePicker stage captures it scaled identically on both sides; sub-pixel
  differences that only appear at full size are outside that check.
