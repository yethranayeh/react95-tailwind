# R95-24 TreeView — decision record

Date 2026-12-14. Task R95-24. The yardstick is the R95-8 harness, now at 119 cases (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip, 9 Slider,
9 TreeView) over 59 themes, of which 4 are captured as pixels. This record says what was ported
and the contract it keeps, the callback-type decision, the keyboard model the port adds because
the reference has none, the ARIA model, the interaction layer it keeps per R95-7 row 7, how the
reference's styles were re-spelled, the nine differences recorded as known ones, what changed
in the harness, what the run measures, and what stays open.

Commits, in order, on top of `126b092` (the Slider record precedes the branch):

| Commit | Subject |
| --- | --- |
| `b1e70f8` | feat(treeview): port TreeView to Tailwind with a keyboard model |
| `024a201` | docs(treeview): show the TreeView with the fork's own components |
| `0645d05` | build(treeview): claim the tree view in the build and API surface |
| `7c6a046` | test(treeview): port the TreeView suite and cover keyboard, typeahead and ARIA |
| `c010260` | test(visual): compare the tree view in an eleventh stage |

## 1. What was ported and the contract kept

`TreeView` is rewritten as Tailwind source in `src/TreeView/`, exported from the new
`src/TreeView/index.ts` (which re-exports `TreeView.tsx`) and re-exported from the package root.
The public surface is the reference's, including the generic id, the props shape, every default
and the forwarded ref.

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `TreeView<T>` | `className`, `defaultExpanded` (default `[]`), `defaultSelected`, `disabled` (default `false`), `expanded`, `onNodeSelect`, `onNodeToggle`, `selected`, `style`, `tree` (default `[]`), plus `CommonStyledProps` | forwarded to the root `<ul>` | `TreeView` |

`TreeLeaf<T>` is the node type: `disabled?: boolean`, `icon?: React.ReactNode`, `id: T`,
`items?: TreeLeaf<T>[]`, `label?: string`. `TreeViewProps<T>` is generic in the same `T`.
Both are exported from `src/TreeView/TreeView.tsx` and re-exported from the family barrel.

- **The elements and roles are pinned.** The root list is `ul[role="tree"]`; an open branch
  renders a nested `ul[role="group"]` inside its `details`. Every node is
  `li[role="treeitem"]`. A leaf renders `li > button`; a branch renders
  `li > details > summary > label` (the shared `StyledLabel`) plus the nested group when open.
  There is no `as` and no wrapper element the library does not render.
- **Controlled and uncontrolled state go through `useControlledOrUncontrolled`.** The internal
  `expanded` state defaults to `defaultExpanded` and is controlled by `expanded`;
  `selectedInternal` defaults to `defaultSelected` and is controlled by `selected`. The toggle
  and select callbacks are wired as the hook's change hooks, as in the reference.
- **`className`, `style` and the ref land on the root `ul`.** `className` merges last through
  `cn`; `style` and the forwarded ref apply to the root only, never to a nested group.
  `displayName` is `'TreeView'`.
- **Selection and expansion are the reference's.** `handleSelect` prevents the default, calls
  `select`, and for a node with children also toggles the branch. `toggleItem` adds or removes
  the id; `onNodeToggle` receives a fresh array with the toggled contents, and is only called
  when the consumer supplied it. The branch's `details open` follows the derived expanded list.
- **Disabled is a state, not a different element.** `disabled` on the tree or `item.disabled` on
  a node (which disables its subtree) marks the node `aria-disabled="true"`, gives it no tab
  stop, skips it in every movement and typeahead search, applies the disabled label classes, and
  makes its click handler only `preventDefault()` — no select, no toggle.
- **The callback types — a deliberate widening.** `onNodeSelect` stays
  `(event: React.MouseEvent<HTMLElement>, id: T) => void` because Enter and Space activate
  through the item's own `.click()`, which produces a real `MouseEvent`. `onNodeToggle` widens to
  `(event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>, expandedIds: T[])`
  because `ArrowRight`/`ArrowLeft` expand and collapse without a click. No new exported type
  name was added; the union is visible to TypeScript consumers whose handlers are explicitly
  annotated, so the change is not silent, and the 1.0 compatibility call belongs to R95-26.
- **The family moved out of the pending list.** `b1e70f8` moved `TreeView` in
  `scripts/component-status.json` and removed `src/TreeView` from the `tsconfig.json` excludes;
  `0645d05` moved `TreeView`, `TreeViewProps` and `TreeLeaf` from pending to supported in
  `scripts/api-surface.json` and extended `scripts/check-consumer.mjs` with an SSR render of the
  tree that checks the export, `role="tree"`, `role="group"`, `role="treeitem"`,
  `aria-level="1"`, `aria-level="2"`, `aria-posinset="1"`, `aria-setsize="2"`,
  `aria-selected="true"` and `aria-expanded="true"` on both `cjs` and `esm`.

The inherited suite was rewritten as a Vitest suite (`7c6a046`) with plain `render` and **28**
tests: the ARIA hierarchy, class/style/ref forwarding and hidden icons, click selection and
toggle, controlled and uncontrolled selection and expansion, number ids, tree-wide and subtree
disabled state, the roving tab stop, every keyboard path below, and the callback payloads. It
moved from `pendingSuites` to `portedSuites` in `test/suites.ts`.

The story (`024a201`) imported the published package, styled-components and `@storybook/react`,
none of which the fork resolves: it now imports `TreeView` from `./index`, `TreeLeaf` as a type
from `./TreeView`, and `Button`/`GroupBox` from `../Button/Button` and `../GroupBox`; the
`styled.div` decorators became inline-styled
`Wrapper` and `Panel` components over `var(--t-material)`. Titles, story names, copy and markup
are unchanged.

## 2. The keyboard model

This is the part that is not a port. The reference TreeView has mouse handlers only; its
treeitems carry no `tabindex` and it has no key handling, so the accessible tree is this task's
work. It owns focus, movement, activation and typeahead only.

- **One roving tab stop on the enabled visible node controls.** Every leaf `<button>` and branch
  `<summary>` renders `tabIndex={0}` when it is the active node, `-1` when it is another node,
  and a disabled control is never the active node (it renders `-1` as well). Collapsed branch
  children are not rendered at all, so they are not in the tab order.
- **A layout effect keeps the active node valid.** On each render it re-reads the enabled
  visible controls. If the active control is still among them, it is kept (refreshing its path
  when the path changed). If it disappeared — for example an ancestor collapsed — the effect
  picks the nearest visible enabled ancestor, and failing that the first enabled visible node.
  When DOM focus was inside the removed subtree, focus is moved to the new active control.
- **Focus promotes the stop.** The root's `onFocus` (focusin) promotes any enabled control that
  receives focus to the active node, so mouse and programmatic focus agree with the keyboard.
  A disabled control never becomes active.
- **Arrows walk the visible enabled nodes without wrapping.** `ArrowDown` moves to the next
  visible enabled node and `ArrowUp` to the previous; at the ends the event is still prevented
  and focus does not move. `Home` and `End` go to the first and last enabled visible nodes.
  Disabled nodes are skipped, and so are the children of a collapsed branch.
- **`ArrowRight` expands, or enters a branch.** On a collapsed branch it calls `onNodeToggle`
  with the toggled ids and the `KeyboardEvent`, without selecting; on an expanded branch it
  moves to the branch's first enabled child; on a leaf it does nothing.
- **`ArrowLeft` collapses, or goes to the parent.** On an expanded branch it calls
  `onNodeToggle` with the `KeyboardEvent`; otherwise it moves to the nearest enabled parent
  item, walking up past disabled ancestors; a collapsed root leaf does nothing.
- **Enter and Space activate once, through the control's own click.** Each prevents the default
  and calls `current.click()`, so a consumer `onNodeSelect`/`onNodeToggle` runs exactly once
  with the resulting click event. A disabled node is not in the enabled control set, so it
  never activates.
- **Typeahead mirrors MenuList exactly.** Only a single printable character counts and space is
  excluded. The buffer survives 500 ms after the last keystroke. A first character searches
  after the current node; repeating the same character cycles through matches; a different
  character after a cycling repeat starts a new one-character search; a buffer built without
  repetition continues as a multi-character prefix from the current node. Matching is a
  case-insensitive prefix on the node's trimmed `label`, over enabled nodes only.
- **Modifier keys are untouched and Escape is never handled.** A key with `ctrlKey`,
  `altKey` or `metaKey` returns unhandled; Escape has no branch, no `preventDefault`, no
  `stopPropagation` and no closing — it stays the consumer's.

## 3. ARIA and the focus highlight

- **Every treeitem states its place in the tree.** Each `li[role="treeitem"]` carries
  `aria-level={level + 1}`, `aria-posinset={index + 1}` and `aria-setsize={tree.length}`.
- **`aria-expanded` is set on branches only.** A branch's treeitem has `aria-expanded` equal to
  its open state; a leaf's treeitem omits the attribute entirely. This is a deliberate accuracy
  fix over the reference, which renders `aria-expanded={isMenuShown}` on every treeitem and so
  marks every leaf `aria-expanded="false"`.
- **`aria-selected` is set on every treeitem**, `true` for the selected id and `false`
  otherwise, as the reference does.
- **Disabled nodes carry `aria-disabled="true"`**, on the treeitem (and, through the tree's
  level, on a disabled branch's whole subtree). Enabled nodes carry no `aria-disabled`
  attribute.
- **Icons are hidden from assistive technology.** The icon span is `aria-hidden`, so the node's
  accessible name is its label text.
- **Disabled means no tab stop, skipped everywhere, inert on click.** A disabled node is left
  out of the enabled control set used by the roving effect, `focusin` promotion, every arrow and
  Home/End movement, and typeahead; its click handler is the bare `preventDefault`.
- **Keyboard focus paints the reference's highlight.** `.tree-focusable:focus .tree-text` sets
  the label text's background to `hoverBackground`, its colour to `materialTextInvert` and a
  `2px dotted focusSecondary` outline. The controls carry `focus:outline-none`, and
  `tree-focusable` is added only to enabled controls (leaf button and branch summary). The
  reference nests this rule inside its styled declarations; the fork spells it as a descendant
  rule in `components.css` with `tree-text` on the `LabelText`.

## 4. The interaction layer, per R95-7

R95-7 row 7 recommends keeping TreeView **hand-written** for 1.0, with SDK Tree as the fallback
for a future major once a string-key adapter can preserve the public API; adopting SDK Tree now
would force string ids. This task follows that: the generic `TreeLeaf<T>` ids are kept, and the
TreeView source imports no `@ui-sdk/*` module. The package's only `@ui-sdk` dependency is
`@ui-sdk/core` pinned by R95-17 for Select's placement, which TreeView does not use;
`@ui-sdk/react`, which carries SDK Tree, is not installed. Everything in the component is local
React and DOM code: the reference's `toggleItem`, `preventDefault`, tree rendering, controlled
state and selection/expansion callbacks, plus the new roving focus and keyboard model.

## 5. Implementation map

| Reference declaration | Fork spelling | Why |
| --- | --- | --- |
| `TreeWrapper`: `position: relative; isolation: isolate`, root `&:before` connector, nested `ul { padding-left: 19.5px }` | root `box-content relative isolate tree-view`; nested `box-content relative isolate pl-[19.5px]` | `tree-view` is the hook for the root's `::before` connector; `box-content` restores the reference's content-box against preflight's document-wide `border-box`, the same fix Tooltip and Slider document |
| `TreeWrapper` / `TreeItem` `li`: `position: relative` and `padding-left: 13px` (leaf) or `0` (branch) | `relative` plus `pl-[13px]` / `pl-0` | one utility per declaration; both branches are static strings for `cn` |
| `Details`: `position: relative; z-index: 2`; `Summary`: `position: relative; z-index: 1; display: inline-flex; align-items: center; color: materialText; user-select: none; padding-left: 18px` plus the focus outline reset | `details` `relative z-[2]`; `summary` `relative z-[1] inline-flex items-center box-content text-material-text select-none pl-[18px] focus:outline-none` | `box-content` restores the box model the reference's reset leaves on a `summary` (preflight makes it border-box, shrinking the measured width by the 18px padding); `focus:outline-none` is the reference's `:focus { outline: none }` |
| `TreeWrapper:before`, `TreeWrapper li:before`, `TreeItem:last-child:after` (root `left: 1px` and nested `left: 1.5px; z-index: 1`), `TreeItem > details > ul:after`, `Summary::-webkit-details-marker`, `Summary:before` (`+` marker) and `Details[open] > summary:before` (`-`) | `.tree-view::before`, `.tree-view li::before`, `.tree-view > li:last-child::after`, `.tree-view ul > li:last-child::after`, `.tree-view li > details > ul::after`, `.tree-view summary::-webkit-details-marker`, `.tree-view summary::before`, `.tree-view details[open] > summary::before`, all unlayered in `src/TailwindTheme/components.css` | a pseudo-element cannot be a utility, and the connector rules are descendant selectors whose properties a component-layer rule would lose to utilities; the root `::before` resets `border: 0 none` before `border-left: 2px dashed var(--t-border-dark)` because preflight's `border: 0 solid` would make the three unpainted sides compute `solid` where the reference's reset leaves them `none` |
| `Text = styled(LabelText)` with `white-space: nowrap` | `LabelText` with `className='whitespace-nowrap tree-text'` | reuses the shared `LabelText`; `tree-text` is the focus highlight hook |
| `TitleWithIcon = styled(StyledLabel)` with `position: relative; z-index: 1; background: none; border: 0; font-family: inherit; padding-top/bottom: 8px; margin: 0` and the focus reset | `titleClasses` (`relative z-[1] bg-none border-0 font-[inherit] pt-[8px] pb-[8px] m-0`) on the branch's `StyledLabel`; the leaf `button` composes the same classes plus `leafTitleClasses` adding `px-[6px] [line-height:normal]` | the reference renders a leaf as a `button` and never overrides the UA padding `1px 6px` or `line-height: normal`; preflight zeroes a button's padding and inherits the cell's line-height, so the leaf restores both while the branch label (a `label` in the reference) keeps neither |
| `StyledLabel` for the branch label, and the shared label classes for the leaf `button` | `StyledLabel` with `$disabled` for the branch; the leaf button uses the newly exported `switchLabelClasses(isNodeDisabled)` from `src/common/SwitchBase.tsx` | the reference's leaf is `TitleWithIcon as="button"` — the same styled label rendered as a button — so the fork composes the same label classes instead of restating them; `switchLabelClasses` is the existing function `StyledLabel` already calls, now exported |
| `focusedElementStyles`: `:focus { outline: none }`, and for enabled nodes `:focus` text with `hoverBackground`, `materialTextInvert` and `2px dotted focusSecondary`; disabled `cursor: default`, enabled `cursor: pointer` | `focus:outline-none` and `tree-focusable` on enabled controls; `.tree-focusable:focus .tree-text` in `components.css`; `cursor-pointer` (enabled) or `cursor-default` (disabled) on the controls | the nested text rule is a descendant selector a utility cannot express; the identity hooks paint nothing themselves |
| `Icon`: `display: flex; align-items: center; justify-content: center; width: 16px; height: 16px; margin-right: 6px`, with `aria-hidden` from the reference's render | `<span aria-hidden className='flex items-center justify-center w-[16px] h-[16px] mr-[6px]'>` | literals, because Tailwind only scans classes that appear in source |
| `TreeItem` renders `aria-expanded={isMenuShown}` on every treeitem, and no tree hierarchy attributes | `aria-level`, `aria-posinset`, `aria-setsize` on every treeitem; `aria-expanded` only on branches; `aria-disabled` on disabled nodes | the ARIA tree model this task requires; section 3 |

## 6. Deliberate differences

All nine tree cases record a difference — DOM and accessibility only, with `computed: []`,
`maxDiffRatio: 0` and `owner: 'R95-24'` — so the eleventh stage passes with **0 unexpected**
differences and **40** cases are recorded in total (R95-13: 9, R95-16: 3, R95-17: 6, R95-18: 2,
R95-21: 6, R95-22: 5, R95-24: 9).

| Case | Subject | Recorded paths | Surfaces |
| --- | --- | --- | --- |
| `tree-default`, `tree-expanded`, `tree-nested`, `tree-selected`, `tree-icons`, `tree-disabled`, `tree-disabled-item` | the root `ul` | 9 to 23 paths each | DOM and accessibility |
| `tree-focus`, `tree-focus-branch` | the first leaf `button` / first branch `summary` | 1 path each (`root.attrs.tabindex`) | DOM and accessibility |

**Why the DOM paths differ.** The fork implements the ARIA tree model: every treeitem carries
`aria-level`, `aria-posinset` and `aria-setsize` (the reference sets none of them), a disabled
node adds `aria-disabled="true"`, a leaf omits `aria-expanded` where the reference sets `false`,
and every control carries the roving `tabindex` (`0` on the tree's active control, `-1` on the
rest) which `react95@4.0.0` never sets. Because the seven tree-state cases measure the root
`ul`, each of those attributes inside it is a recorded path. The two focus cases measure one
control, so only its own roving `tabindex` (`0`, the active control) is recorded; the
treeitems' `aria-level` still reaches the accessibility snapshot.

**Why the accessibility snapshot differs.** Chromium exposes the level and disabled state the
fork now states: the first differing line is the reference's `- treeitem:` against the fork's
`- treeitem [level=1]:` (and `- treeitem [disabled] [level=1]:`, which becomes
`- treeitem [disabled] [expanded] [level=1]:` where the disabled node is expanded too).

**Nothing paints differently anywhere in the stage.** Every tree entry records `maxDiffRatio: 0`
— 0 differing pixels on all four pixel themes — and `computed: []` — 0 differing computed keys
across all 59 themes. The two focus cases also have both sides matching `:focus-visible` and
painting the same ring. All nine tree cases record the ARIA difference and none of them is at
parity; the recorded differences are this task's deliberate accessibility work.

## 7. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Eleventh stage | `STAGES` appends `tree`; `casesFor('tree')` selects the nine new cases | `layout.mjs` is untouched, so the stage is another 4x5 grid in the same eleven-stage layout; every committed baseline for the ten earlier stages still applies |
| `treeCase` shape | a case carries `props`, `tree`, `subject` (default `'tree'`, also `'summary'` or `'control'`), `focus` and `owner: 'R95-24'` | the shape is data, not a second renderer: both fixtures consume the same fields |
| The subject is marked through the forwarded ref | neither library spreads its remaining props, so both `fork/main.jsx` and `reference/main.jsx` mark `data-subject` in the ref callback: on the root `ul` (`subject: 'tree'`), on the first `summary` (`'summary'`), or on the first leaf `li > button` (`'control'`) | a case cannot describe a different tree to each side; the only per-side difference is which library the component comes from |
| One tree, two fixtures | both fixtures render `<TreeView ref={mark} {...entry.props} tree={entry.tree} />` from the same data | same props, font, theme and state on both sides |
| Per-case owner | the nine tree cases carry `owner: 'R95-24'`; everything else keeps its owner or falls back to `DEFAULT_OWNER` | a difference in a tree case cannot be recorded against the task that owned the comparison |
| Two focus cases | `tree-focus` and `tree-focus-branch` drive the existing focus protocol on the control the case names | focus is per document, so each side is focused, asserted to match `:focus-visible`, screenshotted and blurred on its own; both sides paint the same ring |

No normalisation was added or widened. `layout.mjs` is untouched. The self-test logic is
unchanged — its only change is the A3 comment now reading eleven stages — and reports **18**
assertions. The nine cases:

| Case | Subject | Tree and props |
| --- | --- | --- |
| `tree-default` | the root `ul` | `TREE_BASIC`: root branch `beverages` with two leaves, then a root leaf `readme` |
| `tree-expanded` | the root `ul` | `TREE_BASIC`, `defaultExpanded: ['beverages']` |
| `tree-nested` | the root `ul` | `TREE_NESTED`: three levels, `defaultExpanded: ['beverages', 'juices']` |
| `tree-selected` | the root `ul` | `TREE_NESTED`, `defaultExpanded: ['beverages', 'juices']`, `defaultSelected: 'orange'` |
| `tree-icons` | the root `ul` | `TREE_ICONS`: `TREE_BASIC` with a folder icon on every branch and a cup on every leaf, `defaultExpanded: ['beverages']` |
| `tree-disabled` | the root `ul` | `TREE_BASIC`, `disabled: true` (the tree-wide prop) |
| `tree-disabled-item` | the root `ul` | `TREE_DISABLED_ITEM`: `TREE_BASIC` with the first root node disabled, `defaultExpanded: ['beverages']` |
| `tree-focus` | the first leaf `button` | `TREE_BASIC`, focused |
| `tree-focus-branch` | the first branch `summary` | `TREE_BASIC`, focused |

The nine exception entries carry `owner: 'R95-24'`, `computed: []`, `maxDiffRatio: 0`, their DOM
paths and `a11y: true`; their justification is section 6's rule. `--record` wrote four new
reference images, `test/visual/baselines/reference/<theme>/tree.png` (original, blackAndWhite,
blue, candy), so the committed set is **44** stage images (4 pixel themes x 11 stages) and one
determinism session compares **476** cell images (119 cases x 4 pixel themes) instead of 440.
The 31 earlier exception entries stayed byte-identical (`exceptions.json` gained lines only, none
removed). `test/visual/README.md` was updated with the eleventh stage's counts, its exception
rows and the tree paragraph.

## 8. Verification

Every command below exited 0 on the branch head `c010260` on this tree before this record's
commit. The figures were measured on that tree; this record and the overview it updates add to
the measured diff but change no source.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean, exit 0 (`oxlint src`) |
| `npm run typescript` | clean, exit 0; 58 `src` files in the program |
| `npm test` | 21 files, 420 tests (`TreeView` 28; the other 392 unchanged) |
| `npm run build` | `dist/index.mjs` 252.08 kB (gzip 52.65), `dist/index.cjs` 154.57 kB (gzip 41.40), `dist/index.css` 119.65 kB (gzip 30.74); 57 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 24 values, 33 types`, `Pending: 64 names (33 values, 31 types)`, self-test PASS |
| `npm run check:package` | PASS, `Consumer types: OK` |
| `npm run check:consumer` | PASS for `cjs` and `esm`, including `PASS cjs rendered TreeView` and `PASS esm rendered TreeView` |
| `npm run check:migration` | `Progress: 13/28 families migrated`; `Stories (reported separately): 28 files, 15 mention styled-components`; `Specs (reported separately): 39 files, 0 mention styled-components`; `Compiler scope: in sync (58 src files covered)`; `Leakage check PASSED` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| visual check (read from `test/visual/.out/report.md`) | 119 cases, 11 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19; 0 differing computed keys across 0 cases, 173 DOM paths across 37 cases, 11 accessibility cases, 2 of 119 pixel cases; `unexpected: 0`; `resolved: 0`; `known differences: 40 cases recorded (R95-13: 9, R95-16: 3, R95-17: 6, R95-18: 2, R95-21: 6, R95-22: 5, R95-24: 9)` |
| visual self-test (the branch's last run) | 18 PASS / 0 FAIL; 476 cell PNGs and 44 committed stage images; A6 worst 0.00% |

The visual rows were read from `test/visual/.out/report.md` and the branch's last self-test
result; this record does not re-run the browser check. The counts they print are the ones quoted
above.

The port moved the family out of the pending list: **21** implementation `.ts`/`.tsx` files still
import `styled-components` (22 before — this port's `TreeView.tsx` was the one that changed).
`check:migration` decides by substring, so any occurrence of styled-components counts; this
port's component, spec and story mention styled-components zero times.

The measured task diff before this record was **22 files, +1900/−341** (`git diff --stat
126b092..c010260`): the TreeView component, its barrel and the root export, the suite and the
story, the shared `switchLabelClasses` export in `SwitchBase.tsx`, the tree rules in
`components.css`, the manifest and consumer fixture, the `component-status`/`tsconfig` entries,
`test/suites.ts`, and the eleventh stage with its README, exception entries and four reference
images. This record and the overview it corrects add to that number.

## 9. Open and follow-ups

- **The `onNodeToggle` union type is a 1.0 API decision for R95-26.** The engine keys emit a
  `React.KeyboardEvent<HTMLElement>`, which is why the event type widened. Consumers whose
  handler is annotated with the old `React.MouseEvent<HTMLElement>` parameter will see a
  TypeScript error; silently narrowing it back would hide the keyboard path. R95-26 owns the
  compatibility call.
- **A leaf `<button>` keeps the reference's absent `type` attribute**, so a tree inside a
  `<form>` still submits when a leaf is activated (the default `type` of a `<button>` is
  `submit`). Adding `type="button"` would be a DOM change against the reference; left as parity.
- **Keys follow the reference's `item.label`**, so two nodes with the same label collide as
  React keys. The reference has the same key rule and `TreeLeaf<T>` has no separate key field;
  left as parity.
- **Disabled nodes are not focusable.** The ARIA authoring practices allow focusable disabled
  items (`aria-disabled` with a tab stop), but the fork follows the MenuList-consistent model:
  disabled means no tab stop and skipped by every movement and typeahead. Revisiting that is a
  behaviour decision, not a port fix.
- **R95-26 owns the barrel, the `Tree`→`TreeView` alias and the props-type export style.**
  `TreeView`, `TreeViewProps` and `TreeLeaf` are root-exported; the legacy `Tree`/`TreeProps<T>`
  alias in `src/legacy/Tree.tsx` stays with R95-26.
- **The branch is committed, not pushed or merged.**
