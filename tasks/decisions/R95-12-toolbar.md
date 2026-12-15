# R95-12 Toolbar and AppBar — decision record

Date 2026-12-14. Task R95-12. The branch base is `a292c4d` (`origin/master`). The yardstick
is the R95-8 harness, now at 128 cases in 12 stages (14 Frame, 18 Button, 7 Window, 13 Form,
15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip, 9 Slider, 9 TreeView, 9 Toolbar and AppBar),
with **44** recorded exceptions, **48** committed reference images and **4** pixel themes.
`npm ci` was needed at verification time because the shared tree's `node_modules` was on the
Vite 8 branch while the lockfile (and the final chain) are Vite 5.4.21. This record says what
was ported and the contract it keeps, the named-toolbar model the port adds, how the
reference's styles were re-spelled, the four differences recorded as known ones, what changed
in the harness, what the run measures, and what stays open.

Commits, in order, on top of `a292c4d`:

| Commit | Subject |
| --- | --- |
| `392665d` | feat(toolbar): port Toolbar and AppBar to Tailwind |
| `12edf0e` | docs(toolbar): show Toolbar and AppBar with the fork's own components |
| `bbed8b9` | build(toolbar): claim AppBar and Toolbar in the API surface |
| `ee395bc` | test(toolbar): port the Toolbar and AppBar suites |
| `85b5616` | test(visual): compare Toolbar and AppBar in a twelfth stage |
| `2b86e2d` | test(toolbar): assert nested toolbars keep their own items |

This record is the next commit.

## 1. What was ported and the contract kept

`Toolbar` and `AppBar` are rewritten as Tailwind source in `src/Toolbar/` and `src/AppBar/`,
each with a new `index.ts` barrel (`export * from './Toolbar'` / `'./AppBar'`) and re-exported
from `src/index.ts`. The public elements and the forwarded refs are the reference's.

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `Toolbar` | `children`, `noPadding` (default `false`), plus `React.HTMLAttributes<HTMLDivElement>` | forwarded to the root `<div>` | `Toolbar` |
| `AppBar` | `children`, deprecated `fixed` (default `true`), `position` (default `'fixed'`), plus `React.HTMLAttributes<HTMLElement>` and `CommonStyledProps` | forwarded to the root `<header>` | `AppBar` |

- **Toolbar stays a `div`.** It keeps `children`, `noPadding` default `false`, the merged
  `className`, spread HTML props and the forwarded ref, and exports its props type as
  `ToolbarProps`.
- **AppBar stays a `header`.** It keeps `children`, the deprecated `fixed` prop, `position`,
  `AppBarProps`, the merged `className`, spread HTML props, `CommonStyledProps` and the
  forwarded ref.
- **AppBar's position resolution is exact.** The resolved value is
  `fixed === false ? 'absolute' : position`, with `position` defaulting to `'fixed'`. So
  `fixed={false}` forces `absolute` even when a `position` is also passed, while `position`
  overrides the default only when `fixed` is not `false`. The resolved position is written as
  an inline style (`style={{ position: resolvedPosition, ...style }}`), so arbitrary CSS
  position values such as `sticky` work and a consumer's `style` still wins over it.
- **The family moved out of the pending list.** `392665d` moved `AppBar` and `Toolbar` in
  `scripts/component-status.json` and removed `src/AppBar` and `src/Toolbar` from the
  `tsconfig.json` excludes; `bbed8b9` moved `AppBar`, `Toolbar` and `AppBarProps` from pending
  to supported in `scripts/api-surface.json` and added the fork-only `ToolbarProps` to
  supported and additions. `ToolbarProps` has no counterpart in `react95@4.0.0` and supersedes
  R95-9 open note 10.

## 2. The named-toolbar model

This is the part that is not a port. The reference Toolbar is a plain flex `div` with no role,
no `aria-orientation`, no `tabindex` and no key handling. The fork adds an opt-in model; an
unnamed toolbar with no explicit role remains the reference's plain `div` at parity.

- **Naming turns the toolbar on.** A truthy `aria-label` or `aria-labelledby` with no explicit
  `role` gives `role="toolbar"` and `aria-orientation="horizontal"`. An explicit
  `role="toolbar"` enables the same model without a name. Any other explicit `role` disables
  it: the consumer's role is kept, there is no `aria-orientation`, and no roving tabindex is
  written.
- **One roving tab stop.** Among the toolbar's candidates the active item has `tabindex="0"`
  and every other candidate has `tabindex="-1"`. After every render a layout effect keeps the
  active item if it is still a candidate and otherwise picks the first candidate. Focusin on
  a candidate promotes it to the active item.
- **Which items are candidates.** The candidates are `button`, `a[href]` and `[role="button"]`
  whose nearest `[role="toolbar"]` ancestor is this root, so a nested toolbar keeps its own
  items. Excluded are native-disabled items (`:disabled`), `aria-disabled="true"` items,
  anything inside an `[aria-haspopup]` trigger, and anything inside a field or composite
  widget: `input`, `textarea`, `select`, `[contenteditable]:not([contenteditable="false"])`,
  and the roles `slider`, `spinbutton`, `listbox`, `grid`, `tablist`, `menu`, `menubar`,
  `radiogroup` and `tree`.
- **Keys move Left/Right and jump Home/End.** `ArrowRight` moves to the next candidate and
  wraps at the end; `ArrowLeft` moves to the previous candidate and wraps at the start; `Home`
  goes to the first candidate and `End` to the last. There is no Up/Down handling, no
  typeahead and no activation: Tab, Enter, Space and Escape are not intercepted, and a key
  pressed inside a field or composite widget is left to that widget.
- **Modifiers are ignored.** A key with `altKey`, `ctrlKey`, `metaKey` or `shiftKey` returns
  unhandled.
- **The consumer comes first.** The consumer's `onFocus` / `onKeyDown` runs first; if it calls
  `preventDefault()`, the toolbar does not promote focus or move.
- **`tabindex` is written directly on consumer nodes.** The children are arbitrary consumer
  elements, so the toolbar sets `tabIndex` on the rendered DOM nodes rather than wrapping
  them.
- **Nested toolbars are covered by assertion.** `2b86e2d` makes the nesting test assert that
  the outer toolbar contains its own buttons and not the inner toolbar's, and that the inner
  toolbar's buttons stay with the inner root.

## 3. Implementation map

| Reference declaration | Fork spelling | Why |
| --- | --- | --- |
| `StyledToolbar`: `position: relative; display: flex; align-items: center; padding: noPadding ? 0 : 4px` (no `box-sizing`) | `relative flex items-center box-content` with `p-0` or `p-[4px]`, `cn(…, className)` | `box-content` restores the reference's content-box against preflight's document-wide `border-box`, the same fix Tooltip, Slider and TreeView document; `noPadding` selects the padding utility |
| `StyledAppBar`: `createBorderStyles()`, `createBoxStyles()`, then `position`, `top: 0`, `right: 0`, `left: auto`, `display: flex`, `flex-direction: column`, `width: 100%` | `createBorderStyles()`, `createBoxStyles()`, then `top-0 right-0 left-auto flex w-full flex-col`; inline `style={{ position: resolvedPosition, ...style }}` | `createBoxStyles()` carries `inline-block`, placed before `flex` so `tailwind-merge` drops it and the header is a column flex container; the inline position reproduces the reference's `position` declaration and lets `sticky` or consumer `style` work |
| AppBar reference: `position: position ?? (fixed ? 'fixed' : 'absolute')`, passing `position: undefined` when `fixed === false` | `fixed === false ? 'absolute' : position`, `position` default `'fixed'` | same resolution: `fixed={false}` forces absolute even with `position`, otherwise `position` wins |
| Toolbar reference: plain `div`, no role, no key handling | named-toolbar model: `role="toolbar"` + `aria-orientation="horizontal"` when named or explicitly `role="toolbar"`, roving tabindex, focusin promotion, Left/Right/Home/End | the accessibility and keyboard model this task requires; section 2; unnamed toolbars stay at parity |

## 4. Deliberate differences

Four of the nine toolbar cases record a difference — DOM and accessibility only, with
`owner: 'R95-12'`, `computed: []` and `maxDiffRatio: 0` — so the twelfth stage passes with
**0 unexpected** differences and **44** cases are recorded in total (R95-12: 4, R95-13: 9,
R95-16: 3, R95-17: 6, R95-18: 2, R95-21: 6, R95-22: 5, R95-24: 9).

| Case | Subject | Recorded paths | Surfaces |
| --- | --- | --- | --- |
| `toolbar-named` | the root `div` | 5 paths (`role`, `aria-orientation`, three child `tabindex`es) | DOM and accessibility (`a11y: true`) |
| `toolbar-input` | the root `div` | 4 paths (`role`, `aria-orientation`, two child `tabindex`es) | DOM and accessibility (`a11y: true`) |
| `toolbar-popup` | the root `div` | 4 paths (`role`, `aria-orientation`, two child `tabindex`es) | DOM and accessibility (`a11y: true`) |
| `toolbar-focus` | the first `Button` | 1 path (`root.attrs.tabindex`) | DOM and accessibility (`a11y: true`) |

**Why the DOM paths differ.** The fork's named toolbar carries `role="toolbar"` and
`aria-orientation="horizontal"` and puts the roving `tabindex` on its candidate Buttons (`0`
on the active first Button, `-1` on the others), while `react95@4.0.0` renders a plain `div`
with neither attribute and sets no tabindex on its children. `toolbar-input` records no path
for the TextInput between the buttons (it is not a candidate, so its input keeps its own tab
stop), and `toolbar-popup` records no path for the `<Button aria-haspopup="listbox">` trigger
(it is excluded from the roving set).

**Why the accessibility snapshot differs.** The accessibility snapshot is taken per case cell,
not per subject, so the named toolbar's `role="toolbar"` and `aria-orientation` reach it even
when the measured subject is a Button (`toolbar-focus`). Chromium therefore exposes the toolbar
role in all four cases.

**Nothing paints differently anywhere in the stage.** Every toolbar case records
`maxDiffRatio: 0` — 0 differing pixels on all four pixel themes — and `computed: []` — 0
differing computed keys across all 59 themes. The two focus surfaces match `:focus-visible`
and paint the same ring.

The five parity cases are `toolbar-default`, `toolbar-no-padding`, `appbar-fixed`,
`appbar-absolute` and `appbar-sticky`: an unnamed Toolbar or an AppBar has no role and no
roving tabindex on either side, and each records 0 differing pixels and 0 computed keys.

## 5. Specs, stories and API

The inherited suites were rewritten as Vitest suites (`ee395bc`) with plain `render` and
**38** tests — Toolbar **27**, AppBar **11** — covering the element, ref, className/style and
HTML props, `noPadding`, the role and naming rules, roving movement, candidate filtering,
fields and composite widgets, ignored keys, consumer precedence and nested toolbars; for
AppBar the header, children, ref, className, style, HTML props and the `fixed`/`position`
resolution. Both paths moved from `pendingSuites` to `portedSuites` in `test/suites.ts`.

The Toolbar story (`12edf0e`) is new: it imports the fork's `Button`, `TextInput` and
`Toolbar` and has a **default** story and a **no padding** story, with the styled decorator
replaced by an inline-styled `Wrapper`. The AppBar story is ported to the fork's components
(`AppBar`, `Button`, `MenuList`, `MenuListItem`, `TextInput`, `Toolbar`), with an inline
`Separator` stand-in because R95-11 is unmerged. The Window story's Toolbar stand-in was
restored to the real `Toolbar`. `Button.unported.stories.tsx` remains parked: Flat and Thin
both still need `ScrollView` (R95-14), and Thin also needs `Separator` (R95-11).
`.storybook/main.ts` now discovers Frame, Button, Toolbar and AppBar: **6** story ids —
`layout-frame--default`, `controls-button--default`, `controls-button--raised`,
`layout-toolbar--default`, `layout-toolbar--no-padding`, `environment-appbar--default`.

`npm run check:api` reports **Supported: 26 values, 35 types** and **Pending: 61 names (31
values, 30 types)**; `ToolbarProps` is a fork addition with no reference name, superseding
R95-9 open note 10. `scripts/check-consumer.mjs` now renders AppBar with a nested Toolbar on
both `cjs` and `esm` (asserting `<header`, `border-raised`, `bg-material`,
`style="position:absolute"`, `role="toolbar"`, `aria-orientation="horizontal"`,
`aria-label="Tools"`, `p-0`, `box-content`) and type-checks both `AppBarProps` and
`ToolbarProps`. `npm run check:migration` reports **15/28** families migrated, **30** story
files with **13** mentioning styled-components, **39** specs with **0** mentioning it, and
**62** `src` files in the compiler scope in sync.

## 6. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Twelfth stage | `STAGES` appends `toolbar`; `casesFor('toolbar')` selects the nine new cases | `layout.mjs` is untouched, so the stage is another 4x5 grid in the same twelve-stage layout; every committed baseline for the eleven earlier stages still applies |
| `toolbarCase` / `appbarCase` shapes | a toolbar case carries `props`, `buttons`, optional `input` and `popup`, `focus` and `subject` (`'toolbar'` or `'button'`); an AppBar case carries `props` and an optional containing-block `wrapper`; all carry `owner: 'R95-12'` | the shapes are data, not a second renderer: both fixtures consume the same fields and render the same data |
| Same case data on both sides | both fixtures build the same `Toolbar`/`AppBar` tree from the case fields and mark `data-subject` on the root or first Button through the spread props | a case cannot describe a different tree to each side; the only per-side difference is which library the component comes from |
| Per-case owner | the nine toolbar and AppBar cases carry `owner: 'R95-12'` | a difference in this stage cannot be recorded against another task |
| Explicit exception entries | `exceptions.json` gained the four R95-12 entries with `computed: []`, `maxDiffRatio: 0`, their DOM paths and `a11y: true` | every observed difference is still recorded with its owner and justification |

No normalisation was added or widened. `layout.mjs` is untouched. The self-test logic is
unchanged — its only change is the A3 comment now reading twelve stages — and reports **18
PASS / 0 FAIL** over **512** reference cell PNGs, **48** stage images and **7552** probe
records. The nine cases:

| Case | Subject | Content and props |
| --- | --- | --- |
| `toolbar-default` | the root `div` | Buttons `Bold`, `Italic`, `Underline`; `aria-label` unset |
| `toolbar-no-padding` | the root `div` | same three Buttons, `noPadding: true`, unnamed |
| `toolbar-named` | the root `div` | same three Buttons, `aria-label: 'Formatting'` |
| `toolbar-focus` | the first `Button` | same three Buttons, `aria-label: 'Formatting'`, focused |
| `toolbar-input` | the root `div` | Buttons `Bold`, `Italic` with a `TextInput` (`Search...`) between them, `aria-label: 'Formatting'` |
| `toolbar-popup` | the root `div` | Buttons `Cut`, `Copy` plus `<Button aria-haspopup='listbox'>Open</Button>`, `aria-label: 'Formatting'` |
| `appbar-fixed` | the AppBar root | default props inside a relative, transformed wrapper |
| `appbar-absolute` | the AppBar root | `fixed: false` inside a relative wrapper |
| `appbar-sticky` | the AppBar root | `position: 'sticky'` |

`--record` wrote four new reference images,
`test/visual/baselines/reference/<theme>/toolbar.png` (original, blackAndWhite, blue, candy),
so the committed set is **48** stage images (4 pixel themes x 12 stages) and one determinism
session compares **512** cell images (128 cases x 4 pixel themes). `test/visual/README.md` was
updated with the twelfth stage's counts, exception rows and toolbar paragraph.

## 7. Verification

Every figure below was measured on `2b86e2d` after `npm ci` on Vite 5.4.21, before this
docs-only record commit; this record and the overview it updates change no source.

| Command | What it printed |
| --- | --- |
| `npm run lint` | exit 0, **0 warnings** |
| `npm run typescript` | exit 0; **62** `src` files in the program |
| `npm test` | **23 files, 458 tests** (Toolbar 27, AppBar 11) |
| `npm run build` | `dist/index.mjs` 255.43 kB (gzip 53.46), `dist/index.cjs` 156.89 kB (gzip 42.10), `dist/index.css` 119.67 kB (gzip 30.75); **61** `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 26 values, 35 types`, `Pending: 61 names (31 values, 30 types)` |
| `npm run check:package` | PASS, `Consumer types: OK` |
| `npm run check:consumer` | PASS for `cjs` and `esm`, including `rendered AppBar and Toolbar` |
| `npm run check:migration` | `15/28` families migrated; stories 30 files / 13 mention styled-components; specs 39 files / 0 mention styled-components; compiler 62 src files in sync; `Leakage check PASSED` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run check:visual` | 128 cases, 12 stages, 0 unexpected, 0 resolved, 187 DOM paths across 41 cases, 15 accessibility cases, 2 pixel cases, 44 recorded (R95-12: 4), PASS |
| `npm run check:visual:self-test` | 18 PASS / 0 FAIL, 512 cell PNGs, 48 stage images, 7552 probe records |
| `npm run build-storybook` | success, 6 story ids |

The measured task diff before this record was **27 files, +1254/−141**
(`git diff --stat a292c4d..2b86e2d`).

## 8. Open and follow-ups

- **`Button.unported.stories.tsx` cannot return yet.** Flat and Thin still need `ScrollView`
  (R95-14); Thin also needs `Separator` (R95-11).
- **The AppBar story's Separator stand-in is temporary.** It should become the real
  `Separator` after R95-11 merges; `origin/r95-11-primitives` is not merged into master.
- **The named-toolbar model is opt-in.** An unnamed Toolbar has no role and no roving focus;
  changing that default would be a future API decision, not a port fix.
- **There is no vertical orientation and no `orientation` prop.** Only `Left`/`Right` and
  `Home`/`End` are handled. Disabled native buttons are skipped and `aria-disabled` items are
  skipped too, unlike the SDK's focusable-disabled model.
- **The branch is committed, not pushed.**
- **R95-26 owns the legacy aliases (`Bar`→`Handle`, `Cutout`→`ScrollView`, etc.) and any
  compatibility call**, including the export and props-type surface decisions this port adds
  to.
