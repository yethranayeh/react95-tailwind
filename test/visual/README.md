# Visual comparison harness

A dev-only comparison of this fork against the published `react95@4.0.0`. It renders both
libraries in one browser and compares four surfaces for the same props, theme and state:
computed styles, pixels, DOM and an accessibility snapshot. The reference is the oracle; the
fork has to match it, or the difference has to be recorded as a known one. The surfaces are
reported separately, so a difference in one does not read as a failure of another.

None of this is shipped. The reference never enters `src` or `dist`, and nothing here runs
for consumers.

The design record — what is compared, which probe, which normalisations, which exceptions —
is `tasks/decisions/R95-8-visual-comparison.md`.

**Status.** Implemented and passing, with eighty-one recorded differences. `npm run check:visual`
passes over 179 cases in seventeen stages: 1 recorded computed key (`text`) across 1 case, 394 DOM paths
across 77 cases, 42 recorded accessibility cases and 6 of 179 pixel cases, and
`known differences: 81 cases recorded (R95-11: 3, R95-12: 4, R95-13: 9, R95-14: 3, R95-16: 3, R95-17: 6, R95-18: 2, R95-19: 14, R95-21: 6, R95-22: 5, R95-23: 13, R95-24: 9, R95-25: 4)`.
R95-10 closed the Frame and Button port; R95-6 closed the theme-selector gap that owned
the last 211 colour keys, in `tasks/decisions/R95-6-theme-repair.md`. R95-20 extended the harness
with a third stage, the Window stage, in `tasks/decisions/R95-20-window-family.md`, R95-15
added a fourth, the Form stage, in `tasks/decisions/R95-15-textinput-groupbox.md`, R95-16 a
fifth, the Switch stage, in `tasks/decisions/R95-16-radio-checkbox.md`, R95-13 a sixth, the
Menu stage, in `tasks/decisions/R95-13-menulist.md`, R95-17 a seventh, the Select stage,
R95-21 an eighth, the Tabs stage, R95-22 a ninth, the Tooltip stage, R95-18 a tenth, the
Slider stage, R95-24 an eleventh, the TreeView stage, R95-11 a twelfth, the Primitives stage,
R95-12 a thirteenth, the Toolbar stage, R95-14 a fourteenth, the Table stage, R95-19 a
fifteenth, the Inputs stage, in `tasks/decisions/R95-19-number-color-input.md`, and R95-25 a
sixteenth, the DatePicker stage, in `tasks/decisions/R95-25-datepicker.md`, and R95-23 a
seventeenth, the ProgressBar and Counter stage.
Section 11 of the
design record and its addenda say what the comparison found.

## Layout

| Path         | Contents                                                                                                              |
| ------------ | --------------------------------------------------------------------------------------------------------------------- |
| `cases.mjs`  | The shared case list both entries consume: 179 cases — 14 Frame, 18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip, 9 Slider, 9 TreeView, 11 Primitives, 9 Toolbar and AppBar, 9 Table and ScrollView, 14 Inputs, 4 DatePicker, 7 ProgressBar and 6 Counter; none exists on one side |
| `themes.mjs` | The 59 comparison themes and the 4 pixel themes                                                                       |
| `layout.mjs` | Seventeen stages of a 4x5 grid of 200x120 cells; one stage is rendered at a time in an 800x600 document               |
| `reference/` | The isolated fixture package: `react95@4.0.0`, `styled-components@5.3.11`, React `18.3.1`                             |
| `fork/`      | The fork-side entry, which imports the repository's `src/index.ts`                                                    |
| `harness/`   | `build`, `server`, `capture`, `probe`, `dom`, `a11y`, `compare`, `report`, `run`, `self-test`                         |
| `baselines/` | The 68 committed reference images (4 themes x 17 stages) and `exceptions.json`                                        |
| `.out/`      | Generated screenshots, probe tables and reports; not committed                                                        |

## Install

```sh
npm ci                                    # root dependencies (React 19, Vite, Playwright)
npm ci --prefix test/visual/reference     # the reference fixture (React 18)
npx playwright install chromium           # Chromium 160.0.8195.19, revision 1259
```

The reference fixture is installed separately on purpose: `react95@4.0.0`'s styled-components
v5 stack predates React 19, so the reference gets its own React realm inside an iframe and the
library's React 19 stays untouched. CI needs only the first two commands: the pinned Playwright
container already ships the browser.

## Commands

| Command                            | What it does                                                                                                                                                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check:visual`             | Builds both sides, captures them in one Chromium, compares all four surfaces and applies `baselines/exceptions.json`. Exits 0 on pass, 1 on an unexpected difference or reference drift, 2 on a setup error                           |
| `npm run check:visual -- --record` | Re-records the 68 reference images (reference side only) and `exceptions.json` from the current fork — at parity the exception file comes out empty — then runs the whole check and exits on its result                               |
| `npm run check:visual:self-test`   | The harness proof: 18 assertions over determinism, mutation with isolation, the structure of the two documents, the pixel budget and the zero-width bevel normalisation. Determinism is bounded, not exact: the reference at 16 px per cell and 320 px per stage image, the fork at 24 px per cell, and A7 and A8 prove both bounds still fail a real change. Exits 0 on pass, 1 on a failed assertion, 2 on a setup error |

## How it compares

One harness page holds two same-origin iframes, each a separate document: one loads the
reference bundle, the other the fork bundle. Each document is 800x600 CSS pixels at device
scale factor 1, and the page is sized so both sit side by side.

Capture is identical on both sides: `prefers-reduced-motion: reduce`, transitions and
animations disabled by an injected stylesheet, both font weights awaited and asserted loaded,
the theme switched by name through the document's own control, one stage rendered at a time,
and one screenshot per case cell. Focus is per document, so each side is focused, asserted to
match `:focus-visible`, screenshotted and blurred on its own. Chromium is launched on both
sides with `--blink-settings=imageAnimationPolicy=2`, which freezes animated images to their
first frame. The reference Hourglass renders an animated GIF even under
`prefers-reduced-motion`, so without this freeze it would not be a deterministic pixel oracle.
This is a normalisation that applies identically to both sides, not a widening of the gate.

The probe reads the element and its `::before` and `::after`, at rest: focus is a state change
and belongs to the pixel surface, not to the computed-style read. The bevel is taken from
`::before` when the element has no border of its own, because the reference draws bevels on
the pseudo-element and the fork draws them on the element. An outline whose style is `none`
compares as absent, since it paints nothing and `outline-color` would otherwise differ with
the text colour; for the same reason a bevel whose four widths are all `0px` compares its
styles as `none` and its colours as transparent. `box-shadow` and `background-image` compare
as unordered sets of top-level layers. Every normalisation is listed with what it could hide
in the report legend.

## Exceptions

A known difference is recorded per case in `baselines/exceptions.json`. The file holds **eighty-one**
entries today — three owned by `R95-11`, four by `R95-12`, nine by `R95-13`, three by `R95-14`, three by `R95-16`, six by `R95-17`, two by `R95-18`, fourteen by `R95-19`, six by
`R95-21`, five by `R95-22`, thirteen by `R95-23`, nine by `R95-24` and four by `R95-25`:

| Case | Surface | Why it is accepted |
| --- | --- | --- |
| `menu-list`, `menu-list-fullwidth` (2 paths each), `menu-list-inline` (3) | DOM only | the fork's list marks every item with a roving `tabindex` — `0` on the active item, `-1` on the others — because the menu port's keyboard model needs it; `react95@4.0.0` never sets one (its keyboard code is commented out). 0 differing pixels on all four pixel themes, no differing computed key, no differing accessibility snapshot |
| `menu-item-primary`, `menu-item-square`, `menu-item-size-sm`, `menu-item-size-md`, `menu-item-size-lg`, `menu-item-switch` (1 path each) | DOM only | the same `root.attrs.tabindex`: the case measures the item itself, which is the list's first enabled item and therefore the one carrying `0` |
| `select-default`, `select-flat`, `select-width`, `select-no-shadow` (2 paths each) | DOM only | `root.attrs.tabindex` is the Select port's deliberate removal of the reference's positive `tabIndex=1` on the trigger (it jumped the queue ahead of every `0`); the trigger is still a tab stop, at `0`. `root.children[1].attrs.type` is the decoration: both libraries render it through `Button` as a div, and the fork's Button writes its own `type="button"` default to that div while styled-components drops `type` as invalid for a div. 0 differing pixels, no differing computed key, no differing accessibility snapshot |
| `select-disabled`, `select-disabled-flat` (1 path each) | DOM only | the same `root.children[1].attrs.type`. A disabled trigger carries no tabindex on either side, so the deliberate interaction change records nothing there. 0 differing pixels, no differing computed key, no differing accessibility snapshot |
| `radio-focus` | pixels only, 136px | the reference's ring colour is whatever theme's rule styled-components kept after the runtime sweep (violetDark, not the current `materialText`); ring style, width, offset and geometry match in all 59 themes |
| `checkbox-focus` | pixels only, 200px | the same cause on the wider label text |
| `checkbox-indeterminate` | accessibility only | the fork sets the native `indeterminate` property, so Chromium reports `checked=mixed`; the reference passes only `data-indeterminate` and stays unchecked, and nothing paints differently |
| `tabs-default`, `tabs-selected`, `tabs-multirow`, `tabs-multirow-reorder` (2 paths each) | DOM only | the tabs inside `Tabs` carry the generated `aria-controls` and the roving `tabindex` — `0` on the focused tab, `-1` on the others — that this task's keyboard model requires; `react95@4.0.0` sets neither on a tab, and the generated `id` is not a DOM path because the surface drops `id`. Nothing paints differently: 0 differing pixels on all four pixel themes, no differing computed key, no differing accessibility snapshot |
| `tabs-tablist` (6 paths) | DOM only | the case measures the root, so the same two attributes show on its three child tabs, 2 paths each; the root's own paint is at parity. 0 differing pixels, no differing computed key, no differing accessibility snapshot |
| `tabs-body` (1 path) | DOM and accessibility | the fork defaults a `TabBody` to `role="tabpanel"` so a panel can be linked to the generated tab ids (`id` and `aria-labelledby` pass through); the reference renders a plain div with no role, and the role reaches the accessibility snapshot, which differs as measured. 0 differing pixels, no differing computed key |
| `tooltip-top`, `tooltip-bottom`, `tooltip-left`, `tooltip-right` (1 path each) | DOM only | the fork's tip carries `role="tooltip"` so the tooltip is identifiable to assistive technology, as R95-22 requires, while `react95@4.0.0`'s tip span has no role. The hidden tip is otherwise at parity: the port re-spells the reference's placement declarations as arbitrary properties, so every computed key is equal across all 59 themes. 0 differing pixels on all four pixel themes, no differing computed key, no differing accessibility snapshot |
| `tooltip-trigger` (1 path) | DOM only | the fork moves `aria-describedby` from the wrapper onto the focusable child, so the Button is the real trigger and carries the generated tip id, as R95-22 requires; `react95@4.0.0` describes nothing on the button. The wrapper's second tab stop is gone too, but the case measures the Button, so only that one attribute path differs. 0 differing pixels on all four pixel themes, no differing computed key, no differing accessibility snapshot |
| `slider-labels`, `slider-flat` (1 path each) | DOM only | the fork's thumb (`role="slider"`) carries `aria-valuetext` from a labelled mark when the value equals one (2, the `2°C` mark), as R95-18 requires, while `react95@4.0.0` sets no `aria-valuetext`. The accessibility snapshot does not differ (measured `a11y: false`), and nothing paints differently: 0 differing pixels on all four pixel themes, no differing computed key across all 59 themes |
| `tree-default`, `tree-expanded`, `tree-nested`, `tree-selected`, `tree-icons`, `tree-disabled`, `tree-disabled-item` (9 to 23 paths each) | DOM and accessibility | the ARIA tree model R95-24 requires: every one of the fork's treeitems carries `aria-level`, `aria-posinset` and `aria-setsize` (the reference sets none of them), a disabled node adds `aria-disabled="true"`, a leaf omits `aria-expanded` where the reference sets `false`, and every control carries the roving `tabindex` — `0` on the tree's active control, `-1` on the rest — which `react95@4.0.0` never sets. The case measures the root `ul`, so each attribute inside it is a recorded path. Chromium's aria snapshot exposes the level and the disabled state: the first differing line is the reference's `- treeitem:` against the fork's `- treeitem [level=1]:` (and `- treeitem [disabled] [level=1]:`, which becomes `- treeitem [disabled] [expanded] [level=1]:` where the disabled node is expanded too). Nothing paints differently: 0 differing pixels on all four pixel themes, no differing computed key across all 59 themes |
| `tree-focus`, `tree-focus-branch` (1 path each) | DOM and accessibility | the case measures one control, so only its own roving `tabindex` (`0`, because it is the tree's active control) is recorded against the reference's none; the treeitems' `aria-level` still reaches the accessibility snapshot, which first differs on the reference's `- treeitem:` against the fork's `- treeitem [level=1]:`. Nothing paints differently: 0 differing pixels on all four pixel themes with both sides matching `:focus-visible`, no differing computed key across all 59 themes |
| `scroll-view`, `scroll-view-no-shadow` (1 path each) | DOM only | the fork puts a `tabindex` on the scroll region itself (the inner `.custom-scrollbar` div) when its content overflows, so the element that actually scrolls is keyboard reachable as R95-14 requires; `react95@4.0.0` leaves that inner region unfocusable and its consumer `tabIndex` would sit on the outer non-scrolling div. The recorded path is `root.children[0].attrs.tabindex`. Nothing paints differently: 0 differing pixels on all four pixel themes, no differing computed key across all 59 themes, no differing accessibility snapshot |
| `table-head-cell-clickable` (1 path) | DOM only | the fork gives a clickable sort header `tabindex="0"` so it is keyboard operable as R95-14 requires; `react95@4.0.0` attaches `onClick` to the `th` but sets no `tabindex`. The recorded path is `root.attrs.tabindex`, and the sort semantics (`aria-sort`) are identical on both sides. Nothing paints differently: 0 differing pixels on all four pixel themes, no differing computed key across all 59 themes, no differing accessibility snapshot |
| `separator-horizontal`, `separator-vertical` (2 paths each) | DOM and accessibility | the fork's `Separator` carries `role="separator"` and `aria-orientation="horizontal"` / `"vertical"` so the separator is identifiable to assistive technology, while `react95@4.0.0`'s div has neither attribute. The role reaches Chromium's accessibility snapshot, which differs as measured. Nothing paints differently: 0 differing pixels on all four pixel themes and no differing computed key across all 59 themes |
| `handle-default` (1 path) | DOM only | the fork's `Handle` carries `aria-hidden="true"` because the handle is a purely decorative drag affordance, while `react95@4.0.0`'s handle has no `aria-hidden`. Nothing paints differently: 0 differing pixels on all four pixel themes, no differing computed key across all 59 themes and no differing accessibility snapshot |
| `toolbar-named` (5 paths) | DOM and accessibility | the fork's named toolbar is a `role="toolbar"` composite widget with `aria-orientation="horizontal"` and a roving `tabindex` on its three Buttons (`0` on the active first Button, `-1` on the other two), as R95-12's keyboard model requires; `react95@4.0.0` renders a plain div with neither attribute and sets no tabindex on its children. The role and orientation reach Chromium's accessibility snapshot, which differs as measured. Nothing paints differently: 0 differing pixels on all four pixel themes and no differing computed key across all 59 themes |
| `toolbar-input`, `toolbar-popup` (4 paths each) | DOM and accessibility | the same `role`, `aria-orientation` and roving `tabindex` on the toolbar's two Buttons (`0` on the active first, `-1` on the second). In `toolbar-input` the TextInput between the buttons is not a toolbar candidate, so its input keeps its own tab stop with no tabindex change and records no path; in `toolbar-popup` the `<Button aria-haspopup="listbox">` trigger is excluded from the roving set, so it carries no tabindex on either side and records no path. The role and orientation reach the accessibility snapshot. Nothing paints differently: 0 differing pixels on all four pixel themes and no differing computed key across all 59 themes |
| `toolbar-focus` (1 path) | DOM and accessibility | the case measures the focused first Button, so only its own roving `tabindex` (`0`, because it is the active item) is recorded against the reference's none; the toolbar's `role="toolbar"` still reaches the accessibility snapshot, which differs as measured. Nothing paints differently: 0 differing pixels on all four pixel themes with both sides matching `:focus-visible`, no differing computed key across all 59 themes |
| `number-input-default`, `number-input-step`, `number-input-flat`, `number-input-auto-width` (2 paths each) | DOM and accessibility | the task requires one set of steppers with accessible names, so the fork's two stepper buttons carry `aria-label="Increment value"` and `aria-label="Decrement value"` (the recorded paths `root.children[1].children[0].attrs.aria-label` and `root.children[1].children[1].attrs.aria-label`); `react95@4.0.0` leaves both unlabelled, and the names reach Chromium's accessibility snapshot, which differs as measured. Nothing paints differently: 0 differing pixels on all four pixel themes and no differing computed key across all 59 themes |
| `number-input-disabled`, `number-input-disabled-flat`, `number-input-readonly` (2 paths each) | DOM, accessibility and pixels | the same two `aria-label` paths and accessibility difference as the other number-input cases. The recorded pixel difference is a reference-fixture cascade artifact, exactly like `checkbox-focus` under R95-16: styled-components' generated disabled-arrow rules are not theme-scoped, so after the 59-theme sweep the last generated copy wins (`rgb(145,148,75)` border, `rgb(224,225,198)` shadow) instead of the current theme's (`rgb(132,133,132)` / `rgb(254,254,254)`); the fork paints the current theme. In a fresh single-theme session fork and reference are byte-identical (0 px), and the recorded maximum is 0.2% while the record run observed 33/24/27/36 px (0.14%/0.10%/0.11%/0.15%) for `number-input-disabled`, 33/33/27/36 px (0.14%/0.14%/0.11%/0.15%) for `number-input-disabled-flat` and 33/24/27/36 px (0.14%/0.10%/0.11%/0.15%) for `number-input-readonly` across original, blackAndWhite, blue and candy |
| `color-input-default`, `color-input-value`, `color-input-flat`, `color-input-disabled`, `color-input-disabled-flat`, `color-input-focus` (1 path each) | DOM and accessibility | the task requires a single labelled keyboard path to the picker, so the fork defaults the native `input[type=color]` to `aria-label="Color"` (the recorded path `root.attrs.aria-label`); `react95@4.0.0` sets no label, and the name reaches Chromium's accessibility snapshot, which differs as measured. Nothing paints differently: 0 differing pixels on all four pixel themes and no differing computed key across all 59 themes |
| `color-input-labelled` (0 paths) | Accessibility only | the task requires a labelled keyboard path to the picker, and this case passes the caller's `aria-label="Accent color"`, which both libraries spread onto the native `input[type=color]`, so no DOM path differs; the name reaches Chromium's accessibility snapshot, which differs as measured because `react95@4.0.0` leaves the control's accessible name unset. Nothing paints differently: 0 differing pixels on all four pixel themes and no differing computed key across all 59 themes |
| `progress-bar-default`, `progress-bar-zero`, `progress-bar-full`, `progress-bar-tile`, `progress-bar-hide-value`, `progress-bar-no-shadow` (2 paths each) | DOM only | the fork's `role="progressbar"` root exposes the added aria range, `aria-valuemin="0"` and `aria-valuemax="100"` (`root.attrs.aria-valuemin` and `root.attrs.aria-valuemax`), which `react95@4.0.0` omits. Nothing paints differently: 0 differing pixels on all four pixel themes, no differing computed key across all 59 themes and no differing accessibility snapshot |
| `progress-bar-indeterminate` (4 paths) | DOM, accessibility and pixels, 1.2% | the same two added aria range paths, plus the deliberately omitted value text: in the indeterminate state the fork renders no value text where `react95@4.0.0` paints the literal `undefined%` in both bar layers. The probe text is `""` against `"undefined%undefined%"` (`root.children[0].children[0].text` and `root.children[0].children[1].text`), the reference paints a 1.2% pixel difference (`maxDiffRatio: 0.012`) and the accessibility snapshot differs (`a11y: true`) because the reference exposes the value text |
| `counter-default`, `counter-small`, `counter-large`, `counter-xl`, `counter-padded`, `counter-zero` (5 to 6 paths each) | DOM and accessibility | the fork's `Counter` exposes one accessible value (`role="img"` and `aria-label`) and marks each of its decorative `Digit` wrappers `aria-hidden="true"`; `react95@4.0.0` exposes no role, no `aria-label` and the raw segments. Nothing paints differently: 0 differing pixels on all four pixel themes and no differing computed key across all 59 themes |
| `datepicker-default`, `datepicker-no-callbacks`, `datepicker-no-shadow`, `datepicker-leap` (33 paths each) | DOM and accessibility | the fork renders the calendar as an ARIA grid — `role="grid"` with a localized month/year label, row/rowgroup wrappers, seven columnheaders, forty-two gridcells, `aria-selected`, a roving `tabindex` and localized day labels; `react95@4.0.0` renders a flat flex list of day divs with none of it. Four of the 33 paths are inherited from the embedded controls (the month Select trigger's `tabindex` removal and `type` decoration from R95-17; the year NumberInput's two stepper `aria-label`s from R95-19); the other 29 are the grid wrappers, roles, labels and tabindex. Each case is a full Window (~278x409 px) scaled by `scale: 0.28` inside the 200x120 cell, identically on both sides. The accessibility snapshot differs as measured. Nothing paints differently: 0 differing pixels on all four pixel themes and no differing computed key across all 59 themes; the no-callbacks case renders both action buttons disabled. |

Two menu cases record nothing and are at parity: `menu-item-disabled`, because a disabled item has
no `tabindex` on either side, and `menu-list-focus`, because the case hands both sides a consumer
`tabIndex: 0` on the item it focuses (the reference's item has none of its own). The three native
select cases record nothing either: `select-native`, `select-native-flat` and
`select-native-disabled` are at parity on every surface. So do the three standalone tabs —
`tabs-tab`, `tabs-tab-plain` and `tabs-tab-disabled` — which carry neither the roving
`tabindex` nor `aria-controls`, because that pair belongs to a `Tabs` list. Seven of the nine
slider cases are at parity on every surface too: `slider-default`, `slider-marks`,
`slider-step-null`, `slider-disabled`, `slider-flat-disabled`, `slider-vertical` and
`slider-bounds`. The slider stage has no focus case: the focus ring is a keyboard/pointer state and
the visual probe reads the resting subject only; focus is covered by the suite. All nine tree cases
record the ARIA difference above and none of them is at parity; two of them, `tree-focus` and
`tree-focus-branch`, are captured with their control focused, and both sides match `:focus-visible`
and paint the same ring. Eight of the eleven primitives cases are at parity on every surface:
`anchor-default`, `anchor-plain`, `avatar-image`, `avatar-children`, `avatar-square`,
`monitor-default`, `monitor-children` and `hourglass-default`. The other three — the two separator
cases and `handle-default` — record the accessibility attribute differences above and none of them
paints differently.
and paint the same ring. Five of the nine toolbar cases are at parity on every surface too:
`toolbar-default`, `toolbar-no-padding`, `appbar-fixed`, `appbar-absolute` and `appbar-sticky`
render an unnamed Toolbar or an AppBar with no role or roving tabindex on either side; the four
named-toolbar cases (`toolbar-named`, `toolbar-focus`, `toolbar-input`, `toolbar-popup`) record
the fork's deliberate `role="toolbar"`, `aria-orientation` and roving-tabindex differences, and
both sides match `:focus-visible` on `toolbar-focus`.

The six determinate ProgressBar cases — `progress-bar-default`, `progress-bar-zero`,
`progress-bar-full`, `progress-bar-tile`, `progress-bar-hide-value` and
`progress-bar-no-shadow` — are at parity on computed styles, pixels and accessibility, recording only the DOM aria range.
The six Counter cases record only the accessibility contract above: no pixels or computed key
differ. `progress-bar-indeterminate` is the one deliberate paint difference in the stage, the
1.2% pixel difference from the omitted value text.

Everything else is at parity, so a new entry is a decision that needs the task owning the
difference plus a justification. Each entry carries `owner`,
`justification`, `computed` (the differing keys), `dom` (the differing paths), `a11y` (a
boolean) and `maxDiffRatio` (the largest differing-pixel ratio tolerated).

`owner` is per case, not one task for the whole file: a case entry in `cases.mjs` may name
its owner (`owner: 'R95-20'` on the seven window cases, `R95-20` being the task that owns
the Window port, `owner: 'R95-15'` on the thirteen form cases, `owner: 'R95-16'` on the
fifteen switch cases, `owner: 'R95-13'` on the eleven menu cases, `owner: 'R95-17'` on the
nine select cases, `owner: 'R95-21'` on the nine tabs cases, `owner: 'R95-22'` on the five tooltip
cases, `owner: 'R95-18'` on the nine slider cases, `owner: 'R95-19'` on the fourteen inputs cases, `owner: 'R95-24'` on the nine tree cases, `owner: 'R95-25'` on the four datepicker cases, `owner: 'R95-23'` on the thirteen ProgressBar and Counter cases, `owner: 'R95-11'` on the eleven primitives cases and `owner: 'R95-12'` on the nine toolbar and AppBar cases), and a case that names none
falls back to `DEFAULT_OWNER` — `R95-6`, the task that owned the comparison when the Frame and
Button cases were recorded. A recorded difference therefore carries the task whose port owns it.

- A differing key or path that is not recorded fails the run.
- A pixel ratio above its bound fails the run: a recorded maximum plus the 1.00%
  cross-platform budget, or the 0.10% (24 px) floor when no pixel maximum is recorded.
- A case with no recorded pixel maximum that differs within the 24 px floor passes and is
  listed under "Within the pixel floor" in the report (and printed as `WITHIN FLOOR <case>`
  plus `within floor: N cases`), so a creeping change stays visible before it fails.
- A recorded difference that has disappeared is listed under "Resolved exceptions to remove",
  with the file to edit. It does not fail the run.
- A missing exception file is a setup error: there is nothing to compare against.

Recorded pixel maxima are rounded up to a 0.1% guard band, 24 pixels of a 200x120 cell. The
cause is measured, not assumed: the outermost antialias column of `Aa 123` can move by 4
pixels between two Chromium launches, which is below the band and would otherwise fail a
recorded maximum on its own wobble. A painted difference large enough to matter is far above
it.

A case with a recorded maximum is allowed that maximum plus a 1.00% cross-platform
rasterisation budget, 240 pixels of the cell. The maxima were recorded on macOS and CI runs
the same pinned Chromium build on Linux: the first Linux run exceeded 19 of the 32 recorded
maxima in one direction, worst +0.35 points (`button-raised-active` 4.65% against 4.30%).
The budget is absolute because the overshoots do not scale with the case's ratio — the 23.10%
case overshot 0.06 points — so a proportional band would allow the most where the drift is
smallest. A recorded maximum keeps its maximum plus the 1.00% budget, and a drift above the
budget still fails.

A case with no recorded pixel maximum — no exception entry, or an entry that records other
surfaces with `maxDiffRatio: 0` — is allowed at most the 0.10% floor, 24 pixels of a 24,000 px
cell. That is the gate's own guard band, not a component tolerance: PR #28's `check:visual`
failed once with `UNEXPECTED frame-field: pixels 0.04% > 0.00%` and passed on a rerun of the
same commit; computed styles, DOM and a11y were 0, and the change only added scoped `.slider-*`
classes while `frame-field` renders `Aa 123`, the same text-antialias wobble the determinism
checks bound at 16 px on the reference and 24 px on the fork. A difference above the floor
still fails. Every unrecorded case inside the floor is listed under "Within the pixel floor"
in the report with its differing pixels and ratio, so a creeping change is visible even while
it passes.

Pixels are compared on four themes (`original`, `blackAndWhite`, `blue`, `candy`); computed
styles cover all 59 reference themes.

## Determinism

The self-test runs the check's own collection path in two independent sessions — each with a fresh
browser, context and page — and compares them.

- The reference side is bounded, not byte-identical: at most 16 pixels per cell (of 24,000,
  0.067%) and 320 pixels per stage image, across 68 stage images and 716 cell images. Byte
  equality holds on macOS but not in the pinned Linux container, where glyph-edge rasterisation
  moves a few pixels between launches: PR #22 saw 1 of 268 cells over at 6 px (`original/button/button-square-md`,
  x=117..117, y=32..40) and PR #23 saw 5 of 312 cells and 5 of 24 stage images over. 16 is more
  than 2.5x that 6 px worst case and still below the gate's own 24 px (0.1%) guard band, so it
  tolerates nothing the gate would call painted. It is separate from the fork's 24 px and is not
  widened to it: the reference's measurement is its own (the reference's React 18 stack in the
  container) and macOS cannot reproduce the container's rasterisation to tighten it further. A stage
  image is exactly the 4x5 grid of cells, so 320 is 16 x 20 — one rule, not two numbers.
- The fork side is bounded at 24 pixels per cell (of 24,000, 0.1%) instead of byte-identical: the
  two sessions' probe tables, including geometry rounded to 0.01 px, are deep-equal (A1, A2) while
  one antialias column 14 pixels tall (235 against 255, a faint fringe against the cell background)
  differs on the outermost edge of a glyph/border run — `button-default`, `frame-window` and
  `tooltip-top` across themes. The set of differing cells varies between runs; the geometry does
  not, and the columns either side of the fringe are byte-identical, so no edge moved. A synthetic
  1 px horizontal shift of the same cell differs by 390–470 pixels, 28–34x that count, so a real
  layout move looks nothing like this. 14 px is 0.058% of the cell, and 24 px is the gate's own
  0.1% guard band, so the bound tolerates nothing the gate would call painted; the reference bound
  (16/320) is unaffected. A8 keeps it a gate: it mutates a real fork cell from the first session
  and, through the comparator A4 uses, requires 0 px and 24 px to pass, 25 px to fail and a 10x10
  block (100 px) to fail. The assertion prints the worst cell, so a regression to a large number
  stays visible while it passes. `check:visual` is not affected: both sides are captured in one
  launch, and its 0.1% guard band (24 pixels) covers the same wobble.

A3 and A5 are the reference determinism assertions, and they are bounded because they run in-run:
two fresh sessions in this environment must produce reference cells within 16 px and stage images
within 320 px of each other; both print the worst image they saw. A7 keeps that bound a gate rather
than a description: it alters one real reference cell from the first session and requires 0 px and
16 px to pass, 17 px to fail and a 10x10 block (100 px, 0.42% of the cell) to fail, through the
same comparator A3 and A5 use — so widening the bound without agreeing on these expectations fails
A7. A8 does the same for the fork's 24 px bound through the comparator A4 uses: 0 px and 24 px
pass, 25 px fails and the 10x10 block fails. A6 is a different
comparison — the committed oracle against the live capture — and it uses the gate's own 5.00% drift
tolerance (`REFERENCE_DRIFT_TOLERANCE` in `harness/compare.mjs`), not zero. The committed images are
recorded wherever `--record` runs, macOS today, while the gate runs in the pinned Linux container, so
a capture can sit a fraction of a percent away from them without any component changing. Two
tolerances for one comparison deadlock CI: the gate passes at 5.00% and the proof meant to establish
the oracle can never pass at 0%. A baseline stale beyond the tolerance still fails A6, which names
every image that is over it.

D proves the pixel budget rather than the baseline it was measured from: it uses the exception
file's recorded maximum when there is one, and a representative synthetic maximum on a real case
when there is none, so the bound stays proven for a case that records nothing. D3 removes the
case's exception entry and mutates a real fork cell from the first session through
`comparePixels` at the gate's default options: exactly 24 altered px passes and is reported in
`withinFloor` with 24 differing pixels, 25 altered px fails as a pixel difference with
`maxDiffRatio: 0` and `allowedRatio === PIXEL_FLOOR_RATIO`, and a 10x10 block (100 px, 0.42%)
fails. D's last assertion proves the zero-width bevel normalisation on the probe's own `normalise`: two
bevels that paint nothing collapse to one record, while a border that paints still differs on its
width and style.

## Reference images

The committed images under `baselines/reference` come from the reference side only, never from
a fork render. They are a tolerant oracle: at most 5% differing pixels, because they were
recorded on macOS while CI runs in the Linux container. The authoritative gate is the in-run
comparison of both sides in the same browser, which is platform-independent.

## Adding a case

Add it to `cases.mjs`; both entries pick it up there, so the same props, font, theme and state
are applied on each side. Keep the cell inside its stage's 4x5 grid, and use a theme name the
reference exports — `monochrome` is fork-only and excluded. Run `--record` only for a genuinely
new reference case: it rewrites the committed images and the exception file. A difference the
new case reveals is recorded under the task that owns the port, not as a loosened comparison
and never as a fork render in a baseline.

`--record` no longer refuses a run in which nothing differs. That refusal existed because
agreement on every surface was the signature of a fixture rendering the same bundle twice, and
now that the fork is at parity it is the normal state: a run records the 68 reference
images and rewrites `exceptions.json` from what actually differs (today the three R95-11
primitive entries, the four R95-12 toolbar ones, the nine R95-13 DOM-only entries, the three R95-16 ones, the six R95-17 ones,
the two R95-18 ones, the fourteen R95-19 inputs ones, the six R95-21 ones, the five R95-22 ones, the thirteen R95-23 progressbar and counter ones, the nine R95-24 tree ones
and the four R95-25 datepicker ones described above). The protection is kept structurally instead —
before anything is written, the browser is asked whether the reference document carries
styled-components' injected `style[data-styled]` tags and the fork document carries none. One
bundle pointed at both sides fails that assertion, loudly.

## Troubleshooting

| Symptom                                                            | Cause and fix                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The reference frame fails to load, or `react95` cannot be resolved | The reference fixture is not installed: `npm ci --prefix test/visual/reference`                                                                                                                                                                                                                                   |
| Playwright reports the browser is missing, or a version mismatch   | `npx playwright install chromium`; the pin is Chromium `160.0.8195.19`, revision 1259                                                                                                                                                                                                                             |
| `--record` produced reference images that CI then flags as drifted | `--record` ran on the wrong machine or with another Chromium. Record with the pinned browser on macOS, then check that the drift table reads 0.00% in the run that follows                                                                                                                                        |
| A reference drift failure after a Chromium change                  | The committed images are stale against the new rendering. Re-record them with `--record` and say so in the commit; never widen the 5% tolerance to make the run pass                                                                                                                                              |
| A difference appears in one surface only                           | The four surfaces are reported separately by design. A computed-style pass with a pixel failure means something is painted that the probe does not name; a computed difference with no pixel failure is a property that does not paint on that case, such as `position` or `display` on a box that fills its cell |
