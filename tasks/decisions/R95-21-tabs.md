# R95-21 Tabs, Tab and TabBody — decision record

Date 2026-12-13. Task R95-21. The yardstick is the R95-8 harness, now at 96 cases (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs) over 59 themes, of which 4 are
captured as pixels. This record says what was ported and the contract it keeps, the keyboard model
that is not a port, how the tab/panel links stay stable when `TabBody` is composed separately, how
the reference's styles were re-spelled, the six differences it recorded as known ones, what changed
in the harness, what the run measures, and what stays open.

Commits, in order, on top of `r95-17-select`:

| Commit | Subject |
| --- | --- |
| `f69c460` | feat(tabs): port Tabs, Tab and TabBody with a roving tab model |
| `04f6d99` | docs(tabs): show Tabs, Tab and TabBody with the fork's own components |
| `f40ae53` | test(api): claim the tabs family in the surface manifest |
| `7a21482` | test(tabs): port the Tabs specs and cover the roving keyboard model |
| `9965520` | fix(tabs): match the reference's bottom edge and root box |
| `c4978ba` | test(visual): compare the tabs family in an eighth stage |
| `a12cedd` | test(tabs): keep the spec headers free of the counted styled-components word |

## 1. What was ported and the contract kept

`Tabs`, `Tab` and `TabBody` are rewritten as Tailwind source in `src/Tabs/`, exported from the new
`src/Tabs/index.ts` and re-exported from the package root. The public surface is the reference's,
including the shape of each props type and every forwarded ref.

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `Tabs` | `value`, `onChange`, `children`, `rows` (default `1`), plus `Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' \| 'value'>` and `CommonStyledProps` | the root `div` | `Tabs` |
| `Tab` | `children`, `value`, `selected` (default `false`), `onClick(value, event)`, plus `Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' \| 'value'>` and `CommonStyledProps` | the `button` | `Tab` |
| `TabBody` | `children` (required), `role` (default `'tabpanel'`), plus `HTMLAttributes<HTMLDivElement>` and `CommonStyledProps` | the `div` | `TabBody` |

- **`TabsProps` is typed after a `<button>` although `Tabs` renders a `div`.** That is the
  reference's own oddity (`TabsProps` there is
  `Omit<ButtonHTMLAttributes<HTMLButtonElement>, …>`), and it is kept rather than silently
  corrected: a consumer migrating with `type`, `formNoValidate` or `autoFocus` on a `Tabs`
  type-checks on both sides. The one place the port has to live with it is `handleKeyDown`, which
  casts the `div`'s keyboard event to the button flavour the prop type promises before calling a
  consumer `onKeyDown`. R95-26 owns reconciling the type with the element.
- **`value` / `onChange` is unchanged, and the pair is the whole selection model.** `Tabs` compares
  `child.props.value === value` to decide which tab is selected and leaves the state to the
  consumer — it is controlled in the reference's sense, with no internal value and no default. The
  list clones each child with `selected`, a generated `id`, an `aria-controls` and its own
  `onClick`, and that `onClick` calls `onChange(tabValue, event)` with the tab's value and the real
  click event, exactly as the reference did.
- **`rows` and the multi-row split are the reference's arithmetic.** `splitToChunks(nodes, rows)`
  takes near-equal chunks with `Math.ceil(array.length / i)` while `i` counts down, and the row
  that holds the selected tab is spliced to the bottom. So `rows={3}` over nine tabs is 3/3/3, and
  `value` 4 puts the middle row last.
- **`data-testid="tab-row"` is kept**, and stays an ordinary prop on the row wrapper.
- **A null child takes no slot.** The reference's `React.Children.map` callback returns `null` for
  a non-element, which React drops, so a `{cond && <Tab …/>}` that is false never shifted the row
  sizes or the index arithmetic. The port reproduces that with `React.Children.forEach` plus an
  explicit `isValidElement` guard, and assigns each entry the index it has in the original children
  order.
- **The reference's DOM for the three pieces is kept where it is not the task's to change.** The
  root is still `role="tablist"` with no `id` unless the consumer gives one; a standalone `Tab` is
  still a bare `<button role="tab" aria-selected>` with no `id`, no `aria-controls` and no
  `tabindex`; `TabBody` is still a plain `div` with the box and border helpers.
- **No `.styles.tsx` file.** Unlike `Select`, the three components are small enough that the class
  strings live next to the markup (`rowClasses`, `tabClasses`, and the inline string in
  `TabBody`), so there is no helpers module to keep in step with the markup.
- **`TabsContext` is internal to `src/Tabs`.** It carries `isMultiRow`, `focusedTab` and
  `setFocusedTab` from the list to the tabs. `src/Tabs/index.ts` re-exports only the three
  components and their props types, never the context module, and nothing public reads the context;
  a standalone `Tab` sees `null`.
- **All three moved into the barrel's reach and out of the pending list.** `src/index.ts` exports
  `./Tabs`; `check:api` moved `Tabs`, `Tab`, `TabBody`, `TabsProps`, `TabProps` and `TabBodyProps`
  from pending to supported in `f40ae53`.

The inherited suites rendered through `renderWithTheme` from the styled-components era; `7a21482`
replaced them with plain `render` and tests of the contract above and of the keyboard model
(section 2). `Tabs` now runs 23 tests, `Tab` 9 and `TabBody` 5 — **37
added** — and the three files moved from `pendingSuites` to `portedSuites` in `test/suites.ts`.
`a12cedd` then rewrote the three suites' opening comment from "the inherited styled-components era
suite" to "the inherited CSS-in-JS era suite", because `check:migration` decides by substring and
counted the word in a sentence about the reference; the specs now report 0 mentions (section 7).

The story (`04f6d99`) imported the published package, styled-components and `@storybook/react`,
none of which the fork resolves: it now imports `Checkbox`, `GroupBox`, `TextInput`, the `Window`
family and `./index` from `src`, and the decorator's wrapper is an inline style prop over the
`--t-*` variables. Titles, story names and copy are unchanged, including the multi-row story's
"REALLY bad UX" link and its `--t-anchor` colour.

## 2. The keyboard model

This is the part that is not a port. The reference's `Tabs` handles no key at all: its tabs are
plain buttons with no `tabindex`, no arrow keys and no activation key beyond the browser's own click
on Enter and space, and its root has no key handler. What the fork adds is a defined behaviour, and
it owns focus and activation only — never the selection.

- **Activation is manual.** `ArrowRight` / `ArrowLeft` move to the next / previous enabled tab and
  wrap at both ends; `Home` and `End` go to the first and last. None of them selects. `Enter`,
  `Space` or a click select, and both keys do it by calling the focused tab's own `.click()`, so the
  click handler the list injected runs exactly once and `onChange` fires once with the tab's value
  and the real event. `preventDefault` is what keeps the browser's own synthetic click from firing
  on top of it.
- **Why manual rather than selection-follows-focus.** `value` / `onChange` is controlled, so an
  automatic selection on every arrow key would ask the consumer to re-render on every movement; and
  in multi-row mode every selection change reorders the rows (the selected row is spliced to the
  bottom), so automatic activation would move the tab the user is standing on out from under the
  focus ring on each press. Manual keeps movement cheap and the DOM still, and makes selection a
  deliberate key or click. The accessible-tabs pattern allows both; this is the one chosen, and a
  consumer that wants selection-follows-focus can drive `onChange` from a key handler it installs
  itself (an automatic mode prop is a possible later addition, section 8).
- **The consumer comes first.** A consumer `onKeyDown` runs before the list's handling, and its
  `preventDefault` cancels the move; the event it sees is the same one the list then acts on, so an
  `ArrowRight` it does not cancel still moves. Any modifier combination — `alt`, `ctrl`, `meta`,
  `shift` — returns unhandled, so a shortcut is never swallowed. `Escape` is not handled at all:
  no `preventDefault`, no `stopPropagation`, no closing.
- **The list handles its own tabs only.** The handler reads `event.target.closest('[role="tab"]')`
  and returns unless that tab's nearest `[role="tablist"]` ancestor is this root, and it skips
  disabled tabs when it builds the set to move through. A nested `Tabs` therefore keeps its keys,
  and a disabled tab is never a movement target and never a tab stop.
- **A roving tabindex owned by the list.** `Tabs` keeps the roving tab in state and shares it
  through `TabsContext`; a tab inside a list renders `tabIndex={0}` when it is that tab, `-1` when
  it is enabled and is not, and no `tabIndex` at all when it is disabled. The selected tab is the
  default, otherwise the first enabled tab, and the rule is re-evaluated after every render so a tab
  that left the list or was disabled is noticed. Before the first layout effect every tab is `-1`,
  so no two tabs are ever in the tab order at once.
- **A selection change from the outside moves the tab stop without moving focus.** A controlled
  `value` change, or a reset, promotes the newly selected tab to `tabIndex={0}` and leaves the
  browser's focus where it is, because focus belongs to the user and not to the data. The effect is
  keyed on the selected tab's original index rather than on `value`, so a consumer passing a fresh
  object that means the same tab does not re-run it.
- **Focus survives a row reorder.** Moving the selected row to the bottom moves the tab in the DOM,
  which drops the browser's focus. The activated element is remembered on click, and after the
  commit that reorders the rows it is focused again — but only when the activation was on a tab
  that was not already selected (only then can the rows move) and only when focus had fallen to the
  document (never stolen from another element the user had moved to).
- **Movement is one list-level model, not exported.** `focusedTab` lives in the list, not in a
  `useTabs` hook, and nothing about the model is public: there is no `onTabChange`, no `activeTab`
  prop and no exported context.

## 3. Stable tab/panel links, and a `TabBody` composed separately

The tab set is the source of every id, so a row reorder cannot invalidate a link. `Tabs` takes its
namespace from its `id` prop, or from React's `useId` when there is none, and hands each original
child `id` `${baseId}-tab-${originalChildIndex}` and
`aria-controls` `${baseId}-panel-${originalChildIndex}`. The index is the child's place in the
original children order, not its row and not its DOM position, so `value` 4 in a three-row list
still links `store-tab-4` to `store-panel-4` after its row is spliced to the bottom, and a consumer
`id` or `aria-controls` on a `Tab` wins because the clone's generated values are the fallbacks.

`TabBody` defaults to `role="tabpanel"` and passes `id` and `aria-labelledby` through untouched, so
a panel written as a sibling of the list is linked by giving it the generated panel id and the
active tab's id:

```tsx
<Tabs id="store" value={active}>
  <Tab value={0}>Shoes</Tab>
  <Tab value={1}>Clothes</Tab>
</Tabs>
<TabBody id={`store-panel-${active}`} aria-labelledby={`store-tab-${active}`}>
  …
</TabBody>
```

That is the whole answer to the task's requirement — stable links even when `TabBody` is composed
separately: the components do not require nesting or a context to be linked, and the ids are
deterministic from the list and the index, so the consumer can compute them. `Tabs.spec.tsx` renders
this composition and asserts both links, and the story shows the same shape (a `TabBody` next to its
`Tabs`, inside a `WindowContent`). The reference had no such link at all — it gave no ids and
`TabBody` no role — which is why the role is one of the six recorded differences and the generated
`id` is not a recorded path (section 5).

## 4. Implementation map

Every reference declaration had a utility or a shared helper, so nothing in `src/Tabs` needed a rule
in `src/TailwindTheme/components.css`: that file's last change is still R95-13's. Two parent-state
rules became context flags and utilities instead.

| Reference declaration | Fork spelling | Why |
| --- | --- | --- |
| `StyledTabs`: `position: relative`, and in multi-row mode `button { flex-grow: 1 }` with `button:last-child:before { border-right: 2px solid borderDark }` | root `relative box-content`; the multi-row block becomes `isMultiRow` from `TabsContext` → `grow last:before:border-r-2 last:before:border-border-dark` on each tab | a parent selector becomes a context flag, as R95-13 did for the menu's label; `box-content` restores the reference's root box, which preflight's `border-box` had moved (`9965520`) |
| `Row`: `position: relative`, `display: flex`, `flex-wrap: no-wrap`, `text-align: left`, `left: 8px`, `width: calc(100% - 8px)`, and `&:not(:first-child):before` with `content: ''`, `position: absolute`, `right: 0`, `left: 0`, `height: 100%` and a 2px `borderDarkest` / `borderLightest` pair | `rowClasses(isFirstRow)` = `relative flex flex-nowrap text-left left-[8px] w-[calc(100%_-_8px)]`, plus `before:absolute before:inset-x-0 before:h-full before:border-r-2 before:border-l-2 before:border-border-darkest before:border-l-border-lightest` when it is not the first row | `flex-wrap: no-wrap` is not a CSS value and computes `nowrap`, so the port writes the keyword; `inset-x-0` is the `left`/`right` pair |
| `data-testid="tab-row"` as a styled-components `.attrs` | a plain prop on the row `div` | the test marker is data, not style |
| `StyledTab` base: `createBoxStyles()`, `createBorderStyles()`, `position: relative`, `display: inline-flex`, `align-items: center`, `justify-content: center`, `font-size: 1rem`, `height`/`line-height: blockSizes.md`, `padding: 0 8px`, `border-bottom: none`, top radii `5px`, `margin: 0 0 -2px 0`, `cursor: default`, `color: materialText`, `user-select: none`, `font-family: inherit` | `tabClasses`' base set: `createBoxStyles()`, `createBorderStyles()`, `relative inline-flex items-center justify-center text-[1rem] leading-[36px]`, `[border-bottom:none] rounded-t-[5px] cursor-default select-none [font-family:inherit]`, `h-[36px] px-2 py-0 m-0 mb-[-2px]` | `blockSizes.md` is a literal because Tailwind only sees static class strings; the foreground comes from `createBoxStyles()`'s default `materialText`; the bottom edge is `[border-bottom:none]` and not `border-b-0`, which paints a null border as a 0-width one and was the one computed difference the port had to fix (`9965520`) |
| `StyledTab` selected block: `z-index: 1`, `height: calc(blockSizes.md + 4px)`, `top: -4px`, `margin-bottom: -6px`, `padding: 0 16px`, `margin-left: -8px`, and `&:not(:last-child) { margin-right: -8px }` | the selected set, exclusive of the base set: `z-[1] h-[40px] -top-1 m-0 mb-[-6px] px-4 py-0 ml-[-8px] mr-[-8px] last:mr-0` | base and selected are two exclusive sets, not base plus overrides: both would land in the utilities layer, where Tailwind's output order decides the winner and not the order in `cn`; `:not(:last-child)` inverts to `mr-[-8px]` plus `last:mr-0` |
| `StyledTab &:before`: `content: ''`, `position: absolute`, `width: calc(100% - 4px)`, `height: 6px`, `background: material`, `bottom: -4px`, `left: 2px` | `before:absolute before:bottom-[-4px] before:left-[2px] before:box-content before:h-[6px] before:w-[calc(100%_-_4px)] before:bg-material` | the strip is the reference's overlapping 6px flap; `before:box-content` restores `content-box` for it, because the fork's base layer makes every pseudo-element `border-box` and the `calc(100% - 4px)` width is measured content-box in the reference |
| `StyledTab &:focus:after, &:active:after`: `content: ''`, absolute, `left/top: 0`, `width/height: 100%`, `focusOutline`, `outline-offset: -6px` | the same rules as `focus:after:*` and `active:after:*` utilities — `absolute`, `top-0`, `left-0`, `h-full`, `w-full`, `outline-2`, `outline-dotted`, `outline-material-text`, `outline-offset-[-6px]` | the `focus-outline` helper sets a 2px dotted `outline-offset: -4px`, and the reference then overrides the offset, so the ring is spelled out; `:focus` (not `:focus-visible`) is kept here because it is the tab's own pseudo-element and the harness captures the same state on both sides |
| `StyledTabBody`: `createBoxStyles()`, `createBorderStyles()`, `position: relative`, `display: block`, `height: 100%`, `padding: 16px`, `font-size: 1rem` | `createBoxStyles()`, `createBorderStyles()`, `relative block h-full p-[16px] text-[1rem]`, plus `role='tabpanel'` as a default | the role is the task's addition (section 3); every other declaration is a utility |
| the transient `isMultiRow` / `selected` props styled-components swallowed | `isMultiRow` arrives through `TabsContext`, `selected` is a real prop read by `tabClasses` and written as `aria-selected` | transient props existed to keep them out of the DOM; a context value and a destructured prop do the same without a naming convention |

## 5. Deliberate differences

Six of the nine tabs cases record a difference. All six are owned by `R95-21` with `computed: []`,
`a11y: false` (except `tabs-body`) and `maxDiffRatio: 0`, so the eighth stage passes with **0
unexpected** differences and **24** cases are recorded in total (R95-13: 9, R95-16: 3, R95-17: 6,
R95-21: 6).

| Case | Subject | Recorded paths | Surface |
| --- | --- | --- | --- |
| `tabs-default`, `tabs-selected`, `tabs-multirow`, `tabs-multirow-reorder` | the selected tab | `root.attrs.aria-controls`, `root.attrs.tabindex` | DOM only |
| `tabs-tablist` | the root `div` | the same two attributes on each of its three child tabs, 2 paths each | DOM only |
| `tabs-body` | the `TabBody` | `root.attrs.role` | DOM and accessibility |

- **`root.attrs.tabindex` is the task's own change.** The reference's tabs carry no `tabIndex` at
  all, so every tab of a list is a tab stop and the list costs one stop per tab. The fork's roving
  model puts one `0` and the rest at `-1` (section 2). Five cases record it; the standalone tab
  cases record nothing here, because a `Tab` outside a list deliberately keeps the reference's DOM.
- **`root.attrs.aria-controls` is the link the reference never had.** It appears on every tab inside
  a `Tabs` and points at the generated panel id (section 3). The generated `id` that pairs with it
  is *not* a recorded path because the harness's DOM surface drops `id` by design, which is worth
  knowing when reading the six entries: the difference is one attribute larger than the recorded
  lines say.
- **`tabs-tablist` is six paths rather than two because the case measures the root.** The two
  attributes then belong to the root's three child tabs instead of to the subject, and the root's
  own paint is at parity.
- **`root.attrs.role` in `tabs-body` is the accessibility difference, and `a11y: true` is what makes
  it honest.** The fork defaults a `TabBody` to `role="tabpanel"` so a separately composed panel is
  a real panel; the reference renders a plain `div` with no role, and the role reaches the
  accessibility snapshot. Nothing paints differently.
- **Nothing paints differently anywhere in the stage.** Every tabs entry has `maxDiffRatio: 0` and
  no differing computed key on any of the 59 themes; the run's 2 of 96 pixel cases and its other
  accessibility case are R95-16's (the two focus rings and the indeterminate checkbox), not this
  stage's.
- **The three standalone tab cases are the reference-style proof.** `tabs-tab`, `tabs-tab-plain`
  and `tabs-tab-disabled` are at parity on all four surfaces — same DOM, same paint, same
  accessibility — which is what says the `Tab` component itself is the reference's, and that the
  roving pair only appears where the list owns a tab.
- **Two computed differences were found during the port and fixed, not recorded** (`9965520`). The
  first was the selected tab's bottom edge: `border-b-0` writes `border-bottom-width: 0` while
  the reference's `border-bottom: none` writes `border-bottom-style: none`, and the computed
  surface saw that difference; the spelling is now `[border-bottom:none]`. The second was the
  root's box: preflight's `border-box` moved the `calc(100% - 8px)` rows and their 2px frame, so the
  root carries `box-content` like the reference's `div` did. Both are utilities, so neither needed a
  rule in `components.css`.

## 6. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Eighth stage | `STAGES` is `frame`, `button`, `window`, `form`, `switch`, `menu`, `select`, `tabs`; `casesFor('tabs')` selects the new cases | `layout.mjs` is untouched, so it only gains a stage of the same 4x5 grid; every committed baseline for the seven earlier stages still applies |
| `tabsCase` shape | a case carries `component` (`'tabs'`, `'tab'` or `'tabbody'`), `props`, `tabs` (a `[{ text, value, props }]` list in render order, a missing `value` meaning the entry's index), `subject` (`'tablist'`, `'tab'` or `'tabbody'`), `subjectIndex` and `text` | the shape is data, not a second renderer: both fixtures consume the same list |
| The subject is the tab, the root list, or the standalone component — never the row wrapper | `subject: 'tablist'` is the root `div`, `'tab'` is the tab at `subjectIndex`, `'tabbody'` is the panel | neither library forwards props to the row: the reference's is a styled `div.attrs`, and the fork's is a plain `div` with the same `data-testid` |
| One tree, two fixtures | `fork/main.jsx` and `reference/main.jsx` both build the same `Tabs` / `Tab` / `TabBody` tree from that data | a case cannot describe a different tree to each side; the only per-side difference is which library the components come from |
| Per-case owner | the nine tabs cases carry `owner: 'R95-21'`; everything else keeps its owner or falls back to `DEFAULT_OWNER` | a difference in a tabs case can no longer be recorded against the task that owned the comparison |
| No focus case | there is none for the tabs stage, although `tabsCase` still takes the `focus` flag the other stages use | an in-list focus case was recorded first and withdrawn: the reference cell `blackAndWhite/tabs/tabs-focus` differed by **1 px at (77,14)** between two fresh reference sessions — the selected tab's rounded corner under the focus ring — and A3 requires the reference cell to be byte-identical across two sessions, so a focus case cannot be part of the pinned set. Focus is covered by the specs instead: the roving stop, a selection moved from the outside without moving focus, and focus kept across a row reorder |

No normalisation was added or widened. The self-test is still **16** assertions (A1–A6, B1–B4,
C1–C2, D1–D4); its only change is the comment above A3 now reading eight stages. The nine cases:

| Case | Subject | Props |
| --- | --- | --- |
| `tabs-default` | the selected tab | `value: 0` over three tabs |
| `tabs-tablist` | the root `div` | the same three tabs, `subject: 'tablist'` |
| `tabs-selected` | the selected tab | `value: 1` over three tabs |
| `tabs-multirow` | the selected tab | `value: 0`, `rows: 2` over six tabs |
| `tabs-multirow-reorder` | the selected tab | `value: 4`, `rows: 3` over nine tabs — the case that proves a reordered row keeps its links |
| `tabs-tab` | the button | `selected: true` |
| `tabs-tab-plain` | the button | no props — the unselected state |
| `tabs-tab-disabled` | the button | `disabled: true` |
| `tabs-body` | the div | a `TabBody` with text |

The stage added four reference images, `test/visual/baselines/reference/<theme>/tabs.png`, so the
committed set is **32** stage images (4 pixel themes x 8 stages), and one determinism session now
compares **384** cell images (96 cases x 4 pixel themes) instead of 348. `--record` wrote all 32 and
reported 0.00% for every pre-existing image; the eighteen earlier exception entries were restored
byte-for-byte (69 insertions, no deletions). `test/visual/README.md` was updated with the stage's
counts, the eighth stage's row in the known-difference table and the two independent-tab paragraphs,
and `cases.mjs` carries the shape's comment next to `tabsCase`.

## 7. Verification

Every command below exited 0 on the final tree before this record's commit (`cd76d4d`, this record's
commit).

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean, no output (`oxlint src`) |
| `npm run typescript` | clean, no output |
| `npm test` | 18 files, 324 tests (`Tabs` 23, `Tab` 9, `TabBody` 5; the other 287 unchanged) |
| `npm run build` | `dist/index.mjs` 225.07 kB (gzip 45.62), `dist/index.cjs` 136.66 kB (gzip 35.47), `dist/index.css` 115.76 kB (gzip 29.87); 51 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 21 values, 28 types`, `Pending: 72 names (36 values, 36 types)`, self-test PASS |
| `npm run check:package` | PASS |
| `npm run check:consumer` | PASS for `cjs` and `esm`, including `rendered Tabs, Tab and TabBody` |
| `npm run check:migration` | `Progress: 10/28 families migrated`; `Stories (reported separately): 28 files, 18 mention styled-components`; `Specs (reported separately): 39 files, 0 mention styled-components`; `Compiler scope: in sync (52 src files covered)`; `Leakage check PASSED` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run check:visual` | 96 cases, 8 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19; 0 differing computed keys, 38 DOM paths across 21 cases, 2 accessibility cases, 2 of 96 pixel cases; `unexpected: 0`; `resolved: 0`; `known differences: 24 cases recorded (R95-13: 9, R95-16: 3, R95-17: 6, R95-21: 6)`; PASS |
| `npm run check:visual:self-test` | 16 PASS / 0 FAIL; A3 384 PNGs byte-identical, A5 32 PNGs, A4 worst 0 px, 5664 probe records over 59 themes |

The two visual rows are the eighth stage's run; its report is `test/visual/.out/report.md`, and the
counts quoted above are the ones it prints. The gate takes about four minutes, so it is run once
per stage.

The port moved the family out of the pending list: **24** implementation `.ts`/`.tsx` files still
import `styled-components` (27 before — this port's three components were the change).
`check:migration` decides by substring, so any occurrence of the word counts; `a12cedd` exists
because the three new suites' opening comments said "styled-components" while describing the
reference, which kept the specs at three mentions instead of zero.

The measured task diff before this record was **25 files, +1384/−246** (`git diff --stat
de5ad9c..HEAD`): the three components and the context, the family barrel and the root export, the
three suites and the story, the manifest, the consumer fixture's Tabs render, the eighth stage with
its four reference images and its README, `test/suites.ts`, and the `component-status`/`tsconfig`
entries. This record and the two documents it corrects add to that number.

## 8. Open and follow-ups

- **Activation is manual only; there is no automatic mode.** A consumer that wants
  selection-follows-focus has to drive it from its own key handler, because the component offers no
  `activationMode` prop. That is a deliberate default (section 2), and an explicit opt-in prop is a
  plausible later addition — it would not change the default or the recorded DOM. The decision to
  add it belongs to whoever needs it, not to this port.
- **Generated ids use React's `useId` format.** Without an `id` prop a `Tabs` namespaces its tabs as
  `«r0»-tab-0`, which is stable for the lifetime of the render tree but not readable, not stable
  across a full SSR/client remount and not stable between two server renders. Passing a readable
  `id` (`<Tabs id="store">`) gives `store-tab-0` and `store-panel-0` and is what a consumer that
  wants human ids, deep links or SSR-independent names should do; the spec uses it that way, and the
  story's two lists take the generated namespace because they never name a panel.
- **`Tab` renders a bare `<button>` with no `type="button"`, as the reference does.** Inside a
  `<form>` a tab therefore submits the form unless the consumer sets `type="button"` itself. It is
  a contract decision, not an oversight: adding the attribute changes the reference's DOM, so it is
  left with R95-26, which owns the type and attribute cleanup for the family — the same task owns
  `TabsProps`' button-based HTML attributes (section 1).
- **Panels are linked by explicit ids, not by a Tabs-owned panel context.** The reference composes
  `TabBody` as a sibling of the list, so a context would have nothing to attach to; a
  `<TabPanel>`-style wrapper that reads the active tab would be a new API, not a port. Today the
  consumer computes the panel id (section 3), which `Tabs.spec.tsx` demonstrates; the story leaves
  its `TabBody` unlinked because it never needs the pair.
- **The roving tab stop is one list-level model and is not exported.** There is no `useTabs` hook
  and no public `TabsContext`, so a consumer cannot build a custom tab that joins the roving order;
  it can pass `tabIndex` on its own tab, which the spread honours last. If a later task needs
  virtualised or foreign tabs, this is the seam to open.
- **The focus state is proved by the specs, not by a pixel case** (section 6). A future harness that
  can compare a focus case without the reference's 1px corner wobble would close that gap; until
  then the stage reads the resting state, and the ring's class composition and behaviour are pinned
  in `src/Tabs/*.spec.tsx`.
- **R95-26 owns the barrel and the aliases.** `Tabs`, `Tab`, `TabBody` and their three props types
  are root-exported; the legacy barrel, any aliases pointing at this family and the reconciling of
  `TabsProps`' element type stay with R95-26.
