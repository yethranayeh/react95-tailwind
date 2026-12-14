# R95-22 Tooltip — decision record

Date 2026-12-14. Task R95-22. The yardstick is the R95-8 harness, now at 101 cases (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip) over 59 themes, of
which 4 are captured as pixels. This record says what was ported and the contract it keeps, the
interaction layer it adopts and the probe defect it found, the accessibility and trigger model, how
the reference's styles were re-spelled, the five differences it recorded as known ones, what changed
in the harness, what the run measures, and what stays open.

Commits, in order, on top of `r95-21-tabs`:

| Commit | Subject |
| --- | --- |
| `7409aa2` | feat(tooltip): port Tooltip to Tailwind with engine placement and aria |
| `f2094a6` | docs(tooltip): show the Tooltip with the fork's own components |
| `c7c9f9d` | test(api): claim the tooltip in the surface manifest |
| `8b80096` | test(tooltip): port the Tooltip suite and cover the trigger rules |
| `48bc435` | fix(tooltip): restore the reference's tip box |
| `1c76a26` | test(visual): compare the tooltip in a ninth stage |
| `912965d` | fix(tooltip): let the engine own the shown placement |
| `44ecd87` | test(tooltip): prove placement, dismissal and the trigger wiring in a browser |

## 1. What was ported and the contract kept

`Tooltip` is rewritten as Tailwind source in `src/Tooltip/`, exported from the new
`src/Tooltip/index.ts` and re-exported from the package root. The public surface is the reference's,
including the props shape, every default and the forwarded ref.

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `Tooltip` | `children`, `text`, `position` (default `'top'`), `enterDelay` (default `1000`), `leaveDelay` (default `0`), `disableFocusListener` / `disableMouseListener` (default `false`), `className`, `style`, `onFocus` / `onBlur` / `onMouseEnter` / `onMouseLeave`, `onOpen` / `onClose`, plus `Omit<HTMLAttributes<HTMLSpanElement>, 'onBlur' \| 'onClose' \| 'onFocus' \| 'onMouseEnter' \| 'onMouseLeave' \| 'onOpen'>` and `CommonStyledProps` | the tip `span` | `Tooltip` |

- **The DOM order is the reference's.** The wrapper `div` contains the tip `span` first and the
  children after it (`wrapper > tip > children`), and the `forwardRef<HTMLSpanElement>` target is
  the tip, not the wrapper.
- **The four placement requests are kept as the `position` prop.** `position` stays `'top'` by
  default and accepts `'top' | 'bottom' | 'left' | 'right'`; how the engine takes over while shown
  is section 2.
- **Delays, listeners and callbacks behave as the reference.** `onFocus`, `onMouseEnter`, `onBlur`
  and `onMouseLeave` run synchronously when the event reaches the wrapper, and `onOpen` / `onClose`
  run inside their delay timer with the original event. `enterDelay` and `leaveDelay` keep their
  defaults and the two disable flags cut the focus pair and the mouse pair independently. The two
  timers are refs rather than state, both are cleared before either handler starts a new timer, and
  both are cleared on unmount.
- **`className`, `style` and the remaining props still land on the tip, consumer values last.**
  `className` joins the tip's class list last, `style` is applied to the tip, and `...otherProps`
  spreads after the tip's own attributes, so a consumer `role`, `style` or other span prop wins.
- **`event.persist()` is gone.** It is a no-op in React 19 and was dropped from both `handleEnter`
  and `handleLeave`.
- **`as` from `CommonStyledProps` is still not applied as a polymorphic element.** The prop stays
  in the type exactly as the reference typed it; applying it is R95-26's decision.
- **The family moved out of the pending list.** `src/index.ts` exports
  `./Tooltip`; `c7c9f9d` moved `Tooltip` and `TooltipProps` from pending to supported in
  `scripts/api-surface.json`, and extended `scripts/check-consumer.mjs` with an SSR render of the
  Tooltip that checks the wrapper, the tip, `role="tooltip"`, the wrapper's tab stop and that
  `aria-describedby` names the tip's id on both `cjs` and `esm`.

The inherited suite asserted the reference's CSS-in-JS-era behaviour with `jest` globals and legacy
fake timers; `8b80096` rewrote it as a Vitest suite with plain `render` and the contract, trigger,
delay, Escape, unmount and positioning cases — **33** tests, moved from `pendingSuites` to
`portedSuites` in `test/suites.ts`.
Two jsdom gaps are bridged inside the suite rather than in the component: focus and mouse events are
dispatched through the bubbling native events React listens to (`focusin`/`focusout`,
`mouseover`/`mouseout`), and the positioning engine is mocked (`vi.mock('@ui-sdk/core')`), so the
spec asserts the call, its options and its cleanup, not geometry.

The story (`f2094a6`) imported the published package, the CSS-in-JS library and `@storybook/react`,
none of which the fork resolves: it now imports `Button` and `./index` from `src`, and the
decorator's wrapper is an inline style prop over `--t-desktop-background`. Titles, story names and
copy are unchanged.

## 2. The interaction layer, per R95-7

R95-7 recommended `@ui-sdk/core`'s `position` for tethering, edge collision and browser fallbacks
and keeping a component's own interaction model; this task uses it for placement only.

- **`position()` is called through `src/common/position.ts`** with
  `{ side: position, align: 'center', sideOffset: 4 }`, from a layout effect keyed on `[position, show]`.
  The anchor is the wrapper and the element is the tip. The effect's cleanup runs when the tip
  hides, when the `position` prop changes while open and on unmount, and `Tooltip.spec.tsx` asserts
  one cleanup per close and another on unmount.
- **No `@ui-sdk/*` type escapes the wrapper.** `src/common/position.ts` is the whole vendor surface,
  as it is for `Select`; `Tooltip.tsx` imports only our own `position` function and the `PositionSide`
  values are the four prop values.
- **The engine's own JavaScript fallback is delegated, not re-implemented.** `position` is called
  through unchanged and its cleanup wrapped, so whatever it started stops when the effect cleans up.
- **There is no popover and no portal.** A tooltip stays where it is inside the wrapper with
  `z-index: 1`, and needs no outside dismissal, focus scope or top layer — unlike `Select`'s
  `popover="manual"` dropdown, there is nothing to light-dismiss and no focus to return.
- **The hidden tip keeps the reference's four static placement declarations.** They are spelled as
  arbitrary properties with `transform` exactly as the reference wrote it, so the hidden state
  computes identically on every theme. While the tip is shown, the engine's inline
  `position: fixed` and inset own the geometry and the static placement sets are not applied.
- **`box-content` on the tip restores the reference's computed `box-sizing`** (`48bc435`): the tip
  is auto-sized, so its outer box does not change; preflight's document-wide `border-box` default
  changes the computed `box-sizing` key itself, while the reference computes `content-box`, and the
  computed surface compares that key.

**The probe defect and its fix (`912965d`).** The first browser probe run exited 1 with 40/54
assertions passing. While the tip was shown, the static placement classes — including
`transform: translate(...)` — were still applied on top of `position()`'s own placement, so the
rendered rect was shifted twice: the top tip measured a **40px** gap instead of 4px and a centred
axis offset of **−28.9px**, and the flips were partly off-screen (`flip-top` wrote
`data-side="bottom"` but rendered at `y = −4`; `flip-left` wrote `data-side="right"` but rendered
at `x = −27.42`). `912965d` applies the four static sets only while the tip is hidden, leaving the
engine's inline placement un-offset when shown. The probe re-ran at **54/54 PASS** and the visual
stage stayed at parity at rest.

## 3. Accessibility and the trigger model

- **The tip carries `role="tooltip"` and an id.** The id is the consumer's `id` prop when given,
  otherwise React's `useId`; a consumer `role` or `id` still wins, because the spread lands last
  and the consumer `id` feeds the generated tip id.
- **`aria-describedby` sits on the actual trigger.** After commit, a layout effect looks for the
  first descendant matching `a[href], button, input, select, textarea, summary, [contenteditable="true"], [tabindex]`
  — skipping the tip itself, anything with `tabindex="-1"` and disabled controls. When one exists,
  that element is the trigger: its existing `aria-describedby` is merged with the tip id (appended
  only when not already present) and restored on cleanup (removed when there was none before), while
  the wrapper drops its tab stop and its own `aria-describedby`.
- **With plain content the wrapper stays the trigger.** It keeps the reference's `tabIndex={0}`
  and describes itself with the tip id, so plain content remains keyboard-reachable and a focusable
  child costs no second tab stop.
- **Focus and mouse on a child still open the tooltip**, because the listeners stay on the wrapper
  and focus, blur, mouseenter and mouseleave bubble to it. `disableFocusListener` removes the
  wrapper's tab stop and the focus callbacks, as before.
- **Escape clears both timers and hides an open or pending tip**, without calling `onClose` (its
  event union has no key event) and without stopping propagation. Other keys are ignored.
- **Effects do not run during SSR.** The server HTML has the wrapper as the trigger with the tip's
  id; the consumer check pins that. On the client the first layout effect moves the description to
  a focusable child. A focusable element that appears without the Tooltip re-rendering is not
  noticed, because detection is state, not a `MutationObserver`.

## 4. Implementation map

| Reference declaration | Fork spelling | Why |
| --- | --- | --- |
| Wrapper: `position: relative`, `display: inline-block`, `white-space: nowrap` | wrapper `relative inline-block whitespace-nowrap` | one utility per declaration; the wrapper stays a `div` with the listeners and the tab stop |
| Tip: `position: absolute`, `z-index: 1`, `display: block`/`none`, `padding: 4px`, 2px `borderDarkest` border, `background: tooltip`, `box-shadow: shadow`, `text-align: center`, `font-size: 1rem` | `absolute z-[1] box-content p-1 border-2 border-border-darkest bg-tooltip text-center text-[1rem] [box-shadow:var(--shadow-tooltip)]`, toggled by `block`/`hidden` | `box-content` restores the reference's `content-box` box-sizing against preflight's `border-box` (`48bc435`); `--shadow-tooltip` is the documented shadow variable, as in `Select` |
| Positioning styles per `position`: top `top: -4px; left: 50%; transform: translate(-50%, -100%)`, bottom `bottom: -4px; left: 50%; transform: translate(-50%, 100%)`, left `left: -4px; top: 50%; transform: translate(-100%, -50%)`, right `right: -4px; top: 50%; transform: translate(100%, -50%)` | `placementClasses`: `[top:-4px] [left:50%] [transform:translate(-50%,-100%)]`, `[bottom:-4px] [left:50%] [transform:translate(-50%,100%)]`, `[left:-4px] [top:50%] [transform:translate(-100%,-50%)]`, `[right:-4px] [top:50%] [transform:translate(100%,-50%)]` | arbitrary properties keep the exact declarations, `transform` spelling included, so the hidden tip computes identically; applied only while `!show`, because the engine owns the shown geometry (`912965d`) |
| Engine placement | layout effect on `[position, show]`: `positionPopup(wrapper, tip, { align: 'center', side: position, sideOffset: 4 })`, returning its cleanup | cleanup on hide, on a prop change and on unmount; the vendor surface stays in `src/common/position.ts` and the JS fallback is delegated |
| Role and id | tip `role='tooltip'` and `id={tipId}` from `useId(id)`, both before the spread | the tooltip is identifiable and described; consumer values still win last |
| Wrapper tab stop and `aria-describedby` versus a focusable child | wrapper `tabIndex={isUsingFocus && !hasFocusableChild ? 0 : undefined}` and `aria-describedby={hasFocusableChild ? undefined : tipId}`; the trigger effect finds the first focusable descendant, merges the tip id into its `aria-describedby` and restores on cleanup | no second tab stop around a focusable child, plain content still reachable, existing descriptions preserved |
| Timers | `openTimer` and `closeTimer` are `useRef<number \| undefined>(undefined)`, both cleared in `handleOpen`/`handleClose` and on unmount | same delay and callback semantics as the reference without re-render coupling |
| Tip prop spread | `className` is merged last in `cn`, `style={style}`, and `{...otherProps}` spreads last after the tip's own attributes | consumer values land last, as the reference's styled tip did |

## 5. Deliberate differences

All five tooltip cases record a difference. All five are owned by `R95-22` with `computed: []`,
`a11y: false` and `maxDiffRatio: 0`, so the ninth stage passes with **0 unexpected** differences and
**29** cases are recorded in total (R95-13: 9, R95-16: 3, R95-17: 6, R95-21: 6, R95-22: 5).

| Case | Subject | Recorded paths | Surface |
| --- | --- | --- | --- |
| `tooltip-top`, `tooltip-bottom`, `tooltip-left`, `tooltip-right` | the tip `span` | `root.attrs.role` | DOM only |
| `tooltip-trigger` | the `Button` child | `root.attrs.aria-describedby` | DOM only |

- **`root.attrs.role` is the task's accessibility addition.** The fork's tip carries
  `role="tooltip"`; the reference's tip span has no role. The hidden tip is otherwise at parity:
  the placement declarations are re-spelled as arbitrary properties, so no computed key differs on
  any of the 59 themes.
- **`root.attrs.aria-describedby` in `tooltip-trigger` is the real trigger.** The fork's `Button`
  is the trigger and carries the generated tip id; the reference describes nothing on the button.
  The wrapper's second tab stop is gone too, but the case measures the Button, so only that one
  attribute path differs.
- **The removed second tab stop is not a recorded path.** The wrapper cannot be a subject — both
  libraries spread the remaining props onto the tip — and for plain content the wrapper keeps the
  reference's tabindex, so nothing changes there.
- **Nothing paints differently anywhere in the stage.** Every tooltip entry has `maxDiffRatio: 0`,
  0 differing pixels on all four pixel themes, no differing computed key and no differing
  accessibility snapshot; the run's 2 of 101 pixel cases are R95-16's, and its 2 accessibility
  cases are R95-16's `checkbox-indeterminate` and R95-21's `tabs-body`.

## 6. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Ninth stage | `STAGES` adds `tooltip`; `casesFor('tooltip')` selects the new cases | `layout.mjs` is untouched, so it only gains a stage of the same 4x5 grid; every committed baseline for the eight earlier stages still applies |
| `tooltipCase` shape | a case carries `position` (default `'top'`), `subject` (`'tip'` or `'button'`) and `owner: 'R95-22'` | the shape is data, not a second renderer: both fixtures consume the same fields |
| The subject is the tip or the Button, never the wrapper | `subject: 'tip'` marks the tip span, `subject: 'button'` marks the `Button` child | both libraries spread the remaining props onto the tip, so the wrapper cannot carry a marker |
| One tree, two fixtures | `fork/main.jsx` and `reference/main.jsx` build the same `Tooltip` tree from that data, around `<span>Hover me</span>` or `<Button>Hover me</Button>` | a case cannot describe a different tree to each side; the only per-side difference is which library the components come from |
| Per-case owner | the five tooltip cases carry `owner: 'R95-22'`; everything else keeps its owner or falls back to `DEFAULT_OWNER` | a difference in a tooltip case can no longer be recorded against the task that owned the comparison |
| No focus case | there is none for the tooltip stage | the tip is hidden at rest and the shown state is a timed interaction; focus, hover, delays, Escape and placement are covered by the suite and the browser probe |

No normalisation was added or widened. The self-test is now **17** assertions (A1–A7, B1–B4,
C1–C2, D1–D4); this port's only change to it is the comment above A3 now reading nine stages. The
five cases:

| Case | Subject | Props |
| --- | --- | --- |
| `tooltip-top` | the tip | `position: 'top'` |
| `tooltip-bottom` | the tip | `position: 'bottom'` |
| `tooltip-left` | the tip | `position: 'left'` |
| `tooltip-right` | the tip | `position: 'right'` |
| `tooltip-trigger` | the `Button` child | `position: 'top'`, `subject: 'button'` |

A `tooltip-plain` case was designed and dropped: a bare consumer `<span>` subject computes
`content-box` on the reference and `border-box` under the fork because of preflight's
document-wide default. That is not a Tooltip difference and would have needed a fixture-side
compensation, so the stage has five cases. `--record` wrote four new reference images,
`test/visual/baselines/reference/<theme>/tooltip.png`, so the committed set is **36** stage images
(4 pixel themes x 9 stages); one determinism session now compares **404** cell images (101 cases x
4 pixel themes) instead of 384. `--record` reported 0.00% for all 32 earlier images, and the 24
earlier exception entries were restored byte-identical. `test/visual/README.md` was updated with
the ninth stage's counts, its exception rows and the trigger paragraph, and the self-test's
reference-determinism assertions now cover 36 stage images and 404 cell images.

## 7. Verification

Every command below exited 0 on the final tree at `44ecd87`, the branch head before this record's
commit.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean, no output (`oxlint src`) |
| `npm run typescript` | clean, no output (54 src files) |
| `npm test` | 19 files, 357 tests (`Tooltip` 33; the other 324 unchanged) |
| `npm run build` | `dist/index.mjs` 229.33 kB (gzip 46.76), `dist/index.cjs` 139.66 kB (gzip 36.41), `dist/index.css` 116.21 kB (gzip 29.97); 53 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 22 values, 29 types`, `Pending: 70 names (35 values, 35 types)`, self-test PASS |
| `npm run check:package` | PASS, `Consumer types: OK` |
| `npm run check:consumer` | PASS for `cjs` and `esm`, including `rendered Tooltip` |
| `npm run check:migration` | `Progress: 11/28 families migrated`; `Stories (reported separately): 28 files, 17 mention styled-components`; `Specs (reported separately): 39 files, 0 mention styled-components`; `Compiler scope: in sync (54 src files covered)`; `Leakage check PASSED` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run check:visual` | 101 cases, 9 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19; 0 differing computed keys, 43 DOM paths across 26 cases, 2 accessibility cases, 2 of 101 pixel cases; `unexpected: 0`; `resolved: 0`; `known differences: 29 cases recorded (R95-13: 9, R95-16: 3, R95-17: 6, R95-21: 6, R95-22: 5)`; PASS |
| `npm run check:visual:self-test` | 17 PASS / 0 FAIL; A3 404 PNGs, A5 36 PNGs, A4 worst 0 px, 5959 probe records over 59 themes |

The visual rows are the ninth stage's run; its report is `test/visual/.out/report.md`, and the
counts quoted above are the ones it prints. The browser probe behind sections 2 and 3 is a
separate, committed run: `node tasks/decisions/probes/r95-22/run.mjs` exited 0 and printed
`54/54 assertions PASS` in Chromium 160.0.8195.19 (see `tasks/decisions/probes/r95-22/RESULTS.md`).

The port moved the family out of the pending list: **23** implementation `.ts`/`.tsx` files still
import `styled-components` (24 before — this port's `Tooltip.tsx` was the one that changed).
`check:migration` decides by substring, so any occurrence of styled-components counts; this port's
component and specs mention styled-components zero times.

The measured task diff before this record was **25 files, +1991/−241** (`git diff --stat
r95-21-tabs..44ecd87`): the Tooltip component and its barrel, the root export, the suite and the
story, the manifest and consumer fixture, the ninth stage with its four reference images and its
README, the probe directory, `test/suites.ts`, and the `component-status`/`tsconfig` entries. This
record and the overview it corrects add to that number.

## 8. Open and follow-ups

- **`TooltipProps`' callback types are the reference's `HTMLDivElement` events** on a wrapper that
  can be a span child's container. It is an inherited type oddity, left to R95-26 together with the
  `as` decision.
- **A consumer `aria-describedby` passed on the Tooltip still lands on the tip**, as the reference
  spread it, and is not merged into the trigger. That is a deliberate parity and needs a decision.
- **Escape deliberately does not call `onClose`.** Its event union has no key event, so a consumer
  that needs to observe Escape cannot do so through `onClose`.
- **The shown tip is not in the top layer**, so a clipping ancestor clips it. The reference did too;
  `popover="manual"` is the Select pattern and would change stacking, which is out of R95-7 row 4.
- **The SSR first paint has the wrapper as the trigger**, because effects do not run on the server;
  the client's first layout effect moves the description to a focusable child.
- **A focusable child appearing without a Tooltip re-render is missed**, because detection is state
  and not a `MutationObserver`.
- **The probe is Chromium-only, one viewport, and does not cover the disable props, callbacks or
  a custom `id`/`role`.** The suite covers those; the probe measures real layout, placement, flips,
  scrolling, delays and Escape.
- **R95-26 owns the barrel and the aliases.** `Tooltip` and `TooltipProps` are root-exported; the
  legacy barrel, any aliases pointing at this family and the `as` decision stay with R95-26.
