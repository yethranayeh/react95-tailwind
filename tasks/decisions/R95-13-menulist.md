# R95-13 MenuList and MenuListItem — decision record

Date 2026-12-13. Task R95-13. The yardstick is the R95-8 harness, now at 78 cases (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu) over 59 themes, of which 4 are captured as
pixels. This record says what was ported and the contract it keeps, the keyboard model the port
adds because the reference has none, the label-in-menu rule R95-16 deferred to this task, the
nine differences it recorded as known ones, what changed in the harness, what the run measures,
and what stays open.

Commits, in order:

| Commit | Subject |
| --- | --- |
| `2efa706` | feat(menu): port MenuList and MenuListItem with a keyboard model |
| `5e7ce62` | test(menu): port the MenuList specs and cover the keyboard model |
| `b8480c0` | fix(menu): start a new typeahead search after a repeated-character cycle |
| `00dd565` | test(visual): compare the menu family in a sixth stage |
| `421d029` | docs(menu): show MenuList and MenuListItem with the fork's own components |
| `b855cc1` | test(api): claim the menu family in the surface manifest |
| `82b92c6` | test(menu): pin the item hover class composition |

## 1. What was ported and the contract kept

`MenuList` and `MenuListItem` are rewritten as Tailwind source in `src/MenuList/`, exported from
`src/MenuList/index.ts` and re-exported from the package root. The public surface is the
reference's; the only addition is behaviour the reference left unimplemented.

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `MenuList` | `children`, `className`, `fullWidth`, `inline`, `shadow`, `role` (default `'menu'`), `onFocus`, `onKeyDown`, `style`, plus `HTMLAttributes<HTMLUListElement>` and `CommonStyledProps` | forwarded to the `<ul>` | `MenuList` |
| `MenuListItem` | `disabled`, `square` (default `false`), `primary` (default `false`), `size` (default `'lg'`), `onClick`, `style`, plus `HTMLAttributes<HTMLLIElement>` and `CommonStyledProps` | forwarded to the `<li>` | `MenuListItem` |

- **The elements are pinned, and there is no `as`.** The list is `ul[role="menu"]` and the item is
  `li[role="menuitem"]`. `role` is a prop on both (`role = 'menu'` is the default, and a consumer
  role wins, which the suite asserts), but the tag is not: the keyboard model queries
  `[role="menuitem"]` inside `[role="menu"]`, so a consumer that needs an `<a>` puts it inside the
  item — which is what the story does — instead of swapping the item's element. The reference's own
  `as='a'` story needed a `@ts-ignore` for the `href`, so its `as` was never a typed contract;
  section 8 says what replaces it.
- **`className` is merged last** through `cn` on both roots, `style` reaches the root through the
  remaining props, and `children` is the only content either renders. `displayName` is set on
  both, as in the reference.
- **`shadow` is accepted and unused, as the reference does.** `MenuList` declares the prop and
  never reads it; the suite renders the list with and without it, asserts the class name is
  identical and that no `shadow` attribute reached the DOM.
- **Disabled is a state, not a different element.** `disabled` marks the item `aria-disabled`
  (`true` only in that state — the prop is `undefined` by default, so an enabled item carries no
  attribute), sets `pointer-events-none`, paints `createDisabledTextStyles()` (`text-disabled`),
  drops `onClick` and never receives a `tabIndex`. The suite proves a click and both activation
  keys stay silent, and that an enabled item keeps its handler.
- **Sizes are the reference's `blockSizes`, and `primary` is `font-bold`.** `sm`/`md`/`lg` are
  28px, 36px and 44px as height and line-height; `square` also takes that value as width and
  spreads its content with `justify-around`, where a non-square item is `w-auto justify-between`.
  The suite asserts both halves for all three sizes, the `lg` default, and the bold/normal pair.
- **Hover is the reference's pair of declarations.** An enabled item is
  `text-material-text` with `hover:text-material-text-invert hover:bg-hover-background
  hover:cursor-default`; a disabled item shares none of those classes, because
  `text-disabled` lives in `@layer components` and an enabled-state `text-material-text` beside it
  would win.
- **The list paints the reference's frame.** `box-border`, `w-full` or `w-auto`, `p-1`,
  `createBorderStyles({ style: 'window' })`, `createBoxStyles()`, `list-none relative`, and
  `inline-flex items-center` only when `inline`.
- **Placement, visibility and dismissal stay with the consumer.** The list renders no trigger, no
  portal, no positioning wrapper and no self-closing behaviour; it never reads or writes `open`.
  That is the reference's contract, and R95-31 owns the optional popup on top of it.

The inherited suites asserted styled-components output through `renderWithTheme` and
jest-styled-components; `5e7ce62` replaced them with plain `render` and tests of the contract
above. `MenuList` goes from 5 to 31 tests and `MenuListItem` from 9 to 19; both moved from
`pendingSuites` to `portedSuites`. The story (`421d029`) imported the published package,
styled-components and `@storybook/react`, none of which the fork resolves: it now imports from
`./MenuList`, its decorator is an inline-styled flex wrapper with `gap: 1rem` for the old
`& > * { margin-right: 1rem }`, `Handle` and `Separator` are inline-styled stand-ins because
neither is ported, and the `as='a'` item became an item containing the `<a>`. Titles, story names
and copy are unchanged.

## 2. The keyboard model

This is the part that is not a port. The reference's list carries `// TODO keyboard controls` and
its item's `tabIndex` handling is commented out, so the accessible menu is this task's work. It
owns focus and activation only.

- **A roving tabindex owned by the list.** `MenuList` keeps the active item in state and shares it
  through `MenuListContext`; an item renders `tabIndex={0}` when it is that item, `-1` when it is
  enabled and is not, and no `tabIndex` at all when it is disabled.
- **The first enabled item is the tab stop.** A layout effect sets the active item to the first
  enabled item when the current one is absent, so mount, a list whose first item is disabled, and
  an item that leaves the list all land on the same rule. Outside a `MenuList` an enabled item is
  `-1`, which is what the reference's commented-out code chose.
- **Focus moves the stop.** `onFocus` (React's focusin) promotes any enabled item that receives
  focus to the active item, so mouse and programmatic focus and the keyboard agree.
- **Arrows walk the enabled items and wrap.** `ArrowDown` and `ArrowRight` move to the next,
  `ArrowUp` and `ArrowLeft` to the previous; `Home` and `End` go to the first and last. Disabled
  items are skipped by every movement, so from item 1 of `Apple, Banana(disabled), Cherry` both
  `ArrowDown` and `ArrowRight` land on `Cherry`, and `ArrowRight` from `Cherry` wraps to `Apple`.
- **Enter and space activate once, through the item's own click.** Each prevents the default and
  calls `items[index].click()`, so a consumer `onClick` runs exactly once and nothing runs twice.
  A disabled item is not in the item set and has no `onClick`, so it never activates even when a
  consumer hands it `tabIndex={0}` — the suite tests exactly that.
- **Escape is never handled.** No `preventDefault`, no `stopPropagation`, no closing: the suite
  asserts the event still bubbles to a parent and that a consumer which unmounts the list on
  Escape gets to close it.
- **Typeahead: printable single characters, 500 ms buffer.** Only a `key` of length 1 counts
  (space is excluded, so it stays an activation key). The needle is the buffer lower-cased and
  matched against each item's trimmed `textContent` as a prefix, case-insensitively, wrapping
  through the list. A single character searches after the current item; repeating it cycles the
  items that start with it; a different character immediately after a cycling repeat starts a new
  one-character search rather than appending to nothing-matching text (`b8480c0`); a buffer built
  without a repetition continues as a multi-character prefix from the current item, which is why
  `b` then `a` stays on `Banana` instead of wrapping to `Apple`.
- **The consumer comes first, and a descendant's keys are its own.** `onKeyDown` and `onFocus`
  run before the list's handling, and a consumer `preventDefault` cancels it: `ArrowDown` still
  reaches the consumer, and a consumer that prevents it leaves focus and the tab stop untouched.
  A key whose target is inside an item — an `<a>`, an input — returns before any movement, and
  modifier keys (`ctrl`, `alt`, `meta`) return unhandled.
- **SSR renders every enabled item at `-1`.** There is no active item on the server and a layout
  effect picks the first one in the browser, so server HTML carries no `0`; `check:consumer` reads
  `tabindex="-1"` in the packed library's `renderToString` output.

## 3. The label-in-menu rule R95-16 deferred

R95-16 ported `SwitchBase` and left one reference rule out on purpose: the reference resets a
switch label inside a `StyledMenuListItem` to `margin: 0; height: 100%` and inverts its colour on
hover. It belongs to the family that provides the context, and `2efa706` lands it.

| Piece | What it is |
| --- | --- |
| `switch-label` | a hook class on `StyledLabel`, painting nothing of its own |
| `switch-label-disabled` | the same, added only in the disabled state — the reference's `!$disabled` test |
| `.menu-list-item .switch-label` | unlayered: `margin: 0; height: 100%` |
| `.menu-list-item:hover .switch-label:not(.switch-label-disabled)` | unlayered: `color: var(--t-material-text-invert)` |

Both rules live in `src/TailwindTheme/components.css`, unlayered, because the properties they set
are utilities on the label in the fork (`my-[8px]`, `text-material-text`, the flex line box) and
a rule in `@layer components` loses to a utility — the same reason the reset rules R95-15 and
R95-16 added sit there. `.menu-list-item` and `.switch-label` are identity classes that paint
nothing, so the components layer keeps losing to consumer utilities and the layering contract does
not change. `menu-item-switch` proves the rest state: one item whose content is a
`Checkbox label='Extra'`, painting identically on both sides (0 differing pixels on all four pixel
themes, 0 computed keys).

**The painted hover state is captured by no visual surface, and that is a limit rather than a
gap; the class composition is pinned by the spec.** The reference emits its hover rule per theme
with component-id selectors, so every theme's copy matches every rendered item and
styled-components' rule-text dedupe leaves the last theme's colours painting after the 59-theme
sweep — the same cause R95-16 documents for the focus rings. A hover pixel case would therefore
compare a reference that is already wrong in a way the fork is not, and would need a large recorded
`maxDiffRatio` that passes whether or not the fork paints the hover at all, which is a tolerance
for nothing. What the suites pin instead is the composition: the reference's hover colours are the
enabled item's `materialTextInvert` and `hoverBackground` on `:hover`, the fork spells them as the
three hover utilities, and `src/MenuList/MenuListItem.spec.tsx` asserts that an enabled item
carries `hover:text-material-text-invert`, `hover:bg-hover-background` and `hover:cursor-default`
and a disabled item carries none of them. What is verified of the reset itself is its rest state:
`menu-item-switch` paints identically on both sides, and the disabled case also pins the classes
that must not appear (`text-disabled` and `pointer-events-none` present, `text-material-text`
absent).

## 4. Implementation map

| Reference declaration | Fork spelling | Why |
| --- | --- | --- |
| `styled.ul.attrs(() => ({ role: 'menu' }))` | a `forwardRef` `ul` with `role` as a prop, default `'menu'` | `attrs` has no meaning without a styled template, and a consumer role must still win |
| `box-sizing`, `padding: 4px`, `list-style`, `position` and `width` | `box-border` with `p-1`, `list-none relative` and `fullWidth ? 'w-full' : 'w-auto'` | literals; both width branches are static strings, which `cn` resolves last-wins |
| `${createBorderStyles({ style: 'window' })}` and `${createBoxStyles()}` | the same two helpers, called on the `<ul>` | unchanged shared helpers |
| `inline-flex; align-items: center` behind `props.inline` | `inline && 'inline-flex items-center'` | one condition, one place |
| `styled.li` with `$disabled`, `square`, `primary`, `size` as styled props | plain props, destructured before the spread | transient props existed to keep them out of the DOM; destructuring does that with no naming convention |
| `height/line-height: blockSizes[size]` and `width` when square | `sizeClasses` with `h-[28px] leading-[28px]` and `w-[28px]`, … | Tailwind only sees static class strings, so the map cannot be built from `blockSizes` |
| `justify-content: square ? space-around : space-between` | `justify-around` / `justify-between` | literals |
| `pointer-events: $disabled ? none : auto` and `color: theme.materialText` | `pointer-events-none` with `text-disabled`, or `pointer-events-auto text-material-text` | the two states cannot share a colour class without the disabled one losing |
| `&:hover` with the theme's inverted colour and hover background | `hover:text-material-text-invert hover:bg-hover-background hover:cursor-default` | a `hover:` variant per property |
| the commented-out `// tabIndex: tabIndexProp` | a roving tabindex from `MenuListContext` | the port's model, section 2 |
| the label rule inside `StyledMenuListItem` | `.menu-list-item .switch-label` in `components.css` | utilities outrank the components layer, section 3 |

## 5. Deliberate differences

Nine menu cases record a difference, all of them the same one: the DOM path
`attrs.tabindex`, `owner: 'R95-13'`, `computed: []`, `a11y: false`, `maxDiffRatio: 0`. The
sixth stage therefore passes with **0 unexpected** differences, and **12** cases recorded in
total (R95-13: 9, R95-16: 3).

| Case | Subject | Recorded paths |
| --- | --- | --- |
| `menu-list`, `menu-list-fullwidth` | the `ul` | `root.children[0]`, `root.children[1]` `.attrs.tabindex` |
| `menu-list-inline` | the `ul` | `root.children[0..2]` `.attrs.tabindex` |
| `menu-item-primary`, `menu-item-square`, `menu-item-size-sm`, `menu-item-size-md`, `menu-item-size-lg`, `menu-item-switch` | the `li` | `root.attrs.tabindex` |

**Why the difference exists.** The keyboard model is the task, and it requires `tabindex`: the
active item is `0` and every other enabled item is `-1`. The reference never sets it — its only
attempt is commented out — so its items carry no `tabindex` attribute at all. Recording it is the
consequence of implementing what the task asks for, not of drifting from the reference's paint.

**Two menu cases record nothing, and that is also correct.** `menu-item-disabled` measures a
disabled item, which has no `tabindex` on either side. `menu-list-focus` passes a consumer
`tabIndex: 0` on the item it focuses — the reference's item has none of its own, so the case has to
hand both sides the same one to make the focus protocol meaningful — and with the consumer value
spread last the fork's item is `0` as well.

**Nothing paints differently.** Every menu entry has `maxDiffRatio: 0`, `computed: []` and
`a11y: false`; the run reports 0 differing computed keys, 0 accessibility snapshots and 2 of 78
pixel cases, both of them R95-16's switch focus rings. The roving tabindex's state is asserted
where it can be exact — in the specs — and the other three surfaces say the port is
indistinguishable.

## 6. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Sixth stage | `STAGES` is `frame`, `button`, `window`, `form`, `switch`, `menu`; `casesFor('menu')` selects the new cases | `layout.mjs` is untouched, so every committed Frame, Button, Window, Form and Switch baseline still applies and each menu cell takes a slot in the same 4x5 grid |
| `menuCase` shape | a case carries `listProps` for the `ul`, `items` of `{ text, props, switch }`, `subject` (`'menu'` for the `ul` or `'menuitem'` for the `li` at `subjectIndex`) and `focus` | the four surfaces read the element the case names, and the shape is data, not a second renderer |
| One tree, two fixtures | `fork/main.jsx` and `reference/main.jsx` build the identical `MenuList` from that data, with `data-subject` on the list or on the one item the case names, and a `switch` item rendering `<Checkbox label='Extra' />` | a case cannot describe a different tree to each side; the only per-side difference is which library the components come from |
| A consumer `tabIndex` on the focus case | `menu-list-focus` passes `tabIndex: 0` to the item it focuses | the reference's item has no `tabindex` of its own, so without it the reference side could not be focused the way the case means; both sides get the same value |
| Per-case owner | the eleven menu cases carry `owner: 'R95-13'`; everything else keeps its owner or falls back to `DEFAULT_OWNER = 'R95-6'` | a difference in a menu case can no longer be recorded against the task that owned the comparison |
| One focus case | `menu-list-focus` drives the existing focus protocol | focus is per document, so each side is focused, asserted to match `:focus-visible`, screenshotted and blurred on its own; a menu item paints no caret, so the pixel surface stays deterministic |

No normalisation was added or widened. The self-test is still **16** assertions (A1–A6, B1–B4,
C1–C2, D1–D4); its only change is the comment above A3 now reading six stages. The eleven cases:

| Case | Subject | Tree |
| --- | --- | --- |
| `menu-list` | the `ul` | two `sm` items, `Open` and `Close` |
| `menu-list-inline` | the `ul` | `inline`, three `sm` items |
| `menu-list-fullwidth` | the `ul` | `fullWidth`, two `sm` items |
| `menu-item-primary` | the first `li` | `Open` (`sm`, `primary`), then `Close` |
| `menu-item-disabled` | the second `li` | `Open`, then `Close` (`sm`, `disabled`) |
| `menu-item-square` | the `li` | one `square` item, default `lg`, text 🌿 |
| `menu-item-size-sm`, `menu-item-size-md`, `menu-item-size-lg` | the `li` | one `sm`, `md` and `lg` item; `lg` is the default the last case leaves unset |
| `menu-list-focus` | the first `li` | two `sm` items, the first with `tabIndex: 0`, focused |
| `menu-item-switch` | the `li` | one item whose content is `Checkbox label='Extra'` |

The stage added four reference images, `test/visual/baselines/reference/<theme>/menu.png`, so the
committed set is **24** stage images (4 pixel themes x 6 stages), and one determinism session now
compares **312** cell images (78 cases x 4 pixel themes) instead of 268.

## 7. Verification

Run on `82b92c6`, in this order; every command exited 0.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean |
| `npm run typescript` | clean, no output; 39 production `src` files |
| `npm test` | 13 files, 190 tests (`MenuList` 31, `MenuListItem` 19; the other 140 unchanged) |
| `npm run build` | `dist/index.mjs` 176.77 kB (gzip 31.29), `dist/index.cjs` 104.74 kB (gzip 24.48), `dist/index.css` 109.43 kB (gzip 28.94); 38 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 16 values, 23 types`, `Pending: 82 names (41 values, 41 types)`, self-test PASS |
| `npm run check:package` | PASS |
| `npm run check:consumer` | PASS for `cjs` and `esm`, including `rendered MenuList and MenuListItem` |
| `npm run check:migration` | `Progress: 8/28 families migrated`; `Stories (reported separately): 28 files, 20 mention styled-components`; `Specs (reported separately): 39 files, 0`; `Compiler scope: in sync (39 src files covered)`; `Leakage check PASSED` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run check:visual` | `VISUAL: 78 cases, 6 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19`; 0 differing computed keys, 13 DOM paths across 9 cases, 1 accessibility case, 2 of 78 pixel cases; `unexpected: 0`; `resolved: 0`; `known differences: 12 cases recorded (R95-13: 9, R95-16: 3)`; `VISUAL: PASS` |
| `npm run check:visual:self-test` | `SELF-TEST: 16 PASS, 0 FAIL`; 312 reference cell PNGs and 24 stage PNGs byte-identical across two fresh sessions; fork worst 0 px; committed images worst 0.00%; A1/A2 4602 probe records over 59 themes |

The four new reference images drifted 0.00% and the existing 20 stayed byte-identical. The port
moved the family out of the pending list: **28** implementation `.ts`/`.tsx` files still import
`styled-components` (30 before). `check:migration` decides by substring, so any occurrence of the
word counts; the comments this port wrote spell it out only where the sentence is about the
reference.

## 8. Open and follow-ups

- **`src/legacy/ListItem.tsx` still imports `StyledMenuListItem`, which this port no longer
  exports.** R95-9 already records that name as an absent replacement with `MenuListItem` as its
  1.0 replacement. Nothing fails today: `src/legacy` is outside the tsconfig program and the
  build, so the module is neither type-checked nor bundled. R95-26 owns the aliases and the barrel
  and decides whether `ListItem.tsx` re-points at `MenuListItem` or the name is dropped.
- **`as` is not supported, because the element is pinned.** A migrating consumer that used
  `as='a'` replaces it with an `<a>` child — the story shows the shape — or with an `onClick` that
  navigates. The reference's own `as='a'` usage did not type-check, so this is the same capability
  expressed in the surface the keyboard model can see.
- **Enter on a focused item calls the item's click, not a nested anchor's default.** With an `<a>`
  inside the item, the link's own Enter handling is what activates it: the list leaves keys on a
  descendant alone. A menu that must navigate on Enter from the item itself should put the handler
  on the item.
- **R95-31 remains the optional popup.** This task adds no trigger, no portal and no dismissal;
  Escape is deliberately the consumer's, section 2.
- **The painted hover state is not captured (section 3); its class composition is.**
  `MenuListItem.spec.tsx` pins the three hover utilities on an enabled item and their absence on a
  disabled one.
- **The nine recorded differences are this task's to retire** if the reference ever sets a
  `tabindex` of its own, which would turn the recorded path into a "resolved exception to remove"
  line.
- **The measured task diff before this record** was 24 files, +1363/−222, including the two
  specs, the story, the sixth stage, the four reference images, the manifest, the consumer
  fixture's MenuList render and the `tsconfig`/`component-status` entries.
