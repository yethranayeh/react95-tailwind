# R95-18 Slider — decision record

Date 2026-12-14. Task R95-18. The yardstick is the R95-8 harness, now at 110 cases (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip, 9 Slider) over
59 themes, of which 4 are captured as pixels. This record says what was ported and the contract
it keeps, the interaction layer it keeps per R95-7 row 6, the accessibility and `aria-valuetext`
rule, how the reference's styles were re-spelled, the two differences it recorded as known ones,
what changed in the harness, what the run measures, and what stays open.

Commits, in order, on top of `7c1b747` (the tooltip work and its record precede the branch):

| Commit | Subject |
| --- | --- |
| `976a0ad` | docs(slider): show the Slider with the fork's own components |
| `a8a3c58` | feat(slider): port Slider to Tailwind with the shared inset groove |
| `a39c0bc` | build(slider): claim the slider in the build and API surface |
| `5819168` | test(slider): port the Slider suite and cover value text and focus |
| `688b9b8` | test(visual): compare the slider in a tenth stage |
| `e0e3360` | test(slider): keep the suite header free of the removed library name |

The story commit `976a0ad` precedes the port commit in history because the story worker
finished first.

## 1. What was ported and the contract kept

`Slider` is rewritten as Tailwind source in `src/Slider/`, exported from the new
`src/Slider/index.ts` and re-exported from the package root. The public surface is the
reference's, including the props shape, every default and the forwarded ref.

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `Slider` | `defaultValue`, `disabled` (default `false`), `marks` (default `false`), `max` (default `100`), `min` (default `0`), `name`, `onChange`, `onChangeCommitted`, `onMouseDown`, `orientation` (default `'horizontal'`), `size` (default `'100%'`), `step` (default `1`), `value`, `variant` (default `'default'`), plus `Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' \| 'onChange' \| 'onMouseDown'>` and `CommonStyledProps` | the wrapper `div` | `Slider` |

`SliderProps` and `SliderOnChangeHandler` (`(value: number) => void`) are exported from
`src/Slider/Slider.tsx` and re-exported from the barrel.

- **The DOM order is the reference's.** The wrapper `div` contains the hidden input first, then
  the ticks, then the groove, then the thumb (`wrapper > hidden input > ticks > groove > thumb`).
  The `forwardRef<HTMLDivElement>` target is the wrapper. Each labelled tick also contains a
  mark `div` with `aria-hidden`, `data-testid="mark"` and the label text.
- **Marks expand exactly as the reference did.** `marks={true}` with a finite `step` becomes the
  evenly spaced list from `min` to `max` by `step`; an array is used as given; anything else
  (including `true` with `step: null`) is `[]`. Ticks are rendered from the non-empty list with
  `data-testid="tick"`, a key of `(value / (max - min)) * 100` and an inline `left` (horizontal)
  or `bottom` (vertical) percentage.
- **The touch and pointer model is the reference's.** Mouse down calls `onMouseDown`, prevents
  the default, focuses the thumb, shows the focus ring, updates the value and `onChange` at the
  pointer, and attaches `mousemove`/`mouseup` listeners to `ownerDocument(sliderRef.current)`.
  Touch start is attached to the wrapper in an effect; it prevents the default, records
  `changedTouches[0].identifier` in `touchId`, focuses the thumb, updates the value and attaches
  `touchmove`/`touchend` to the document. `trackFinger` ignores touches with another identifier;
  release commits `onChangeCommitted` and clears `touchId`. All four document listeners are
  removed on release and on unmount.
- **The callbacks are the reference's.** `onChange` fires on every pointer/touch move and on
  each accepted key; `onChangeCommitted` fires on mouseup/touchend and on each accepted key, both
  with the new `number`. The comment about passing the event to callbacks is still there.
  `useControlledOrUncontrolled` receives `onChange ?? onChangeCommitted` as its change hook.
- **The key map is the reference's.** `Home` → `min`, `End` → `max`, `PageUp`/`PageDown` →
  ±10% of the range when `step` is truthy, `ArrowRight`/`ArrowUp` → +`step` (or the next mark
  when `step` is `null`), `ArrowLeft`/`ArrowDown` → −`step` (or the previous mark); any other key
  returns without `preventDefault`. Accepted keys prevent the page scroll, round to step when
  `step` is truthy, clamp to `min..max`, set the value, show the focus ring and fire both
  callbacks.
- **The hidden input is the reference's.** `<input type="hidden" disabled={disabled} name={name}
  value={valueDerived ?? 0} />`, inside the wrapper before the ticks.
- **Class, style and remaining props land on the wrapper, consumer values last.** `className`
  joins the wrapper's class list last through `cn`, `style` spreads after the inline
  `width`/`height` (`getSize(size)`), and `{...otherProps}` spreads last after the wrapper's own
  attributes, so a consumer `role`, `data-*` or `aria-label` wins. `aria-valuetext` is the one
  prop pulled out of `otherProps`; section 3 says where it lands. The forwarded ref is forked
  with the focus-visible ref (`useForkRef(ref, handleFocusRef)`), so both reach the wrapper.
- **The family moved out of the pending list.** `src/index.ts` exports `./Slider`; `a39c0bc`
  moved `Slider`, `SliderOnChangeHandler` and `SliderProps` from pending to supported in
  `scripts/api-surface.json`, updated `scripts/component-status.json` and removed `src/Slider`
  from the `tsconfig.json` excludes. It also extended `scripts/check-consumer.mjs` with an SSR
  render of the Slider that checks the export, `role="slider"`, `aria-valuenow="30"`,
  `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuetext="30°C"`, `type="hidden"` and
  `name="heat"` on both `cjs` and `esm`.

The inherited Slider suite was rewritten as a Vitest suite (`5819168`, header cleaned in
`e0e3360`) with plain `render` and **35** tests — callbacks, touch identifier, orientation,
pointer drag, `step: null`, disabled rendering and focusability, the key map (including `min` as
the step origin and the tiny-step rounding cases), marks, `aria-valuetext`, focus visibility,
attributes and hidden input, ref/`className`/`style`, and controlled/uncontrolled values — moved
from `pendingSuites` to `portedSuites` in `test/suites.ts`. One jsdom gap is bridged inside the
suite: `getBoundingClientRect` is mocked to the 100×20 (or 20×100 vertical) track, since jsdom
has no layout.

The story (`976a0ad`) imported the published package, the CSS-in-JS library, `@storybook/react`
and a styled-components decorator, none of which the fork resolves: it now imports `Slider` and
`SliderOnChangeHandler` from `./index`, and the decorator's wrapper and layout use inline style
props over `var(--t-material)`/`var(--t-canvas)`. Titles, story names and copy are unchanged.

## 2. The interaction layer, per R95-7

R95-7 row 6 recommended keeping Slider **hand-written**, and this task follows it: there is no
`@ui-sdk/*` dependency anywhere in the Slider source. The SDK slider cannot express marks or
`step: null` snap-to-mark — its probe offers a native `input[type=range]` per thumb, no marks or
ticks at all, and its own `PageDown`/RTL quirks — while ours already had its own pointer,
touch, keyboard and snap-to-mark model.

- **Copied verbatim.** The provenance comment, `percentToValue`, `trackFinger`,
  `ownerDocument`, `findClosest`, the marks memo, `handleKeyDown`, `getNewValue`, the four
  touch/mouse handlers, the `touchstart` effect and its cleanup, `useControlledOrUncontrolled`,
  `useIsFocusVisible`, `useForkRef`, `useEventCallback`, `clamp`, `roundValueToStep` and
  `getSize` are the reference's. The only code-level type adjustments are `ownerDocument`'s
  parameter widened to `Element | null` and explicit `| null`/`| undefined` on the two refs.
- **The hidden input stays.** It is the reference's (with its own "should we keep the hidden
  input ?" comment); dropping it would change the submitted form value, so it is preserved.
- **Nothing about the pointer/keyboard model changed**, including the `step === null`
  PageUp/PageDown edge in section 8. What changed is the styling layer and the new
  `aria-valuetext` rule, described in the next two sections.

## 3. Accessibility and focus model

- **The thumb carries the slider role and state.** It is `role="slider"` with
  `aria-valuemin={min}`, `aria-valuemax={max}`, `aria-valuenow={valueDerived}`,
  `aria-orientation={orientation}`, `aria-disabled={disabled ? true : undefined}` and
  `tabIndex={disabled ? undefined : 0}` — the thumb is the tab stop, and a disabled slider has
  none. The wrapper has no tab stop.
- **The new `aria-valuetext` rule.** The component destructures `'aria-valuetext': ariaValueText`
  from its props. The value is `ariaValueText ?? (markLabel || undefined)`: an explicit consumer
  prop wins, otherwise the label of a mark whose `value` equals the current value is used,
  otherwise the attribute is omitted. It is set on the **thumb** (`aria-valuetext={valueText}`),
  not the wrapper; because the prop was destructured, it no longer spreads onto the wrapper as
  it did in the reference.
- **Focus visibility keeps the reference's mechanism, not `:focus-visible` CSS.**
  `useIsFocusVisible` decides thumb focus through `isFocusVisible(event)`, but pointer, touch
  and keyboard interactions all set the `focusVisible` state (`mouseDown`, `touchStart`,
  `touchMove`, `keyDown` set it true; `handleBlur` clears it and calls `onBlurVisible`, which
  arms the 100ms visibility-change timer). The wrapper's identity hook is the `slider-focused`
  class, and the ring is `.slider-wrapper.slider-focused::before { outline: 2px dotted
  var(--t-material-text); }` in `components.css` — a pointer or touch drag therefore shows the
  same dotted ring as a keyboard move, exactly as the reference did. The default thumb carries
  `focus:outline-none` so the wrapper `::before` ring is the only focus outline; the flat thumb's
  `createFlatBoxStyles()` outline is preserved.
- **Marks are hidden from assistive technology.** Each label `div` is `aria-hidden`, as before.
  The thumb's accessible name still comes from consumer props on the wrapper: see section 8.

## 4. Implementation map

| Reference declaration | Fork spelling | Why |
| --- | --- | --- |
| `Wrapper`: `display: inline-block`, `position: relative`, `touch-action: none`, orientation `width`/`height` from `size` with `margin-bottom: 1.5rem`/`margin-right: 1.5rem`, `pointer-events: none` when disabled else `auto` | `box-content relative inline-block touch-none`, `mb-[1.5rem]`/`mr-[1.5rem]`, `pointer-events-none`/`pointer-events-auto`, plus `slider-wrapper` and orientation/marks/focus modifier classes; the `width`/`height` stays in the inline `style` as `getSize(size)` | `box-content` restores the reference's computed `content-box` against preflight's document-wide `border-box`, the same fix Tooltip documents; the dimensional style preserves `size` exactly |
| `Wrapper:before`: `content: ''`, `display: inline-block`, `position: absolute`, horizontal `top: -2px; left: -15px; width: calc(100% + 30px); height: 39px` (41px with marks), vertical `left: -6px; top: -15px; height: calc(100% + 30px); width: 39px` (41px with marks), focused `outline: 2px dotted ${theme.materialText}` | `.slider-wrapper::before`, `.slider-wrapper-marks::before`, `.slider-wrapper-vertical::before`, `.slider-wrapper-vertical.slider-wrapper-marks::before` and `.slider-wrapper.slider-focused::before` in `src/TailwindTheme/components.css` | a pseudo-element cannot be expressed as a utility on the element; the class switch keeps the exact geometry, the 39px/41px marks switch, the vertical overrides and the dotted focus outline |
| `StyledGroove`/`StyledFlatGroove` = `styled(StyledScrollView)` plus shared absolute geometry: vertical `bottom: 0; left: 50%; transform: translateX(-50%); height: 100%; width: 8px`, horizontal `left: 0; top: 50%; transform: translateY(-50%); height: 8px; width: 100%`; flat overrides the four border colours and `:before`'s four border colours | `inset-surface absolute` plus the same orientation geometry utilities (`bottom-0 left-1/2 h-full w-[8px] [transform:translateX(-50%)]` / `left-0 top-1/2 h-[8px] w-full [transform:translateY(-50%)]`), and `slider-groove-flat` on `variant: 'flat'`; `.slider-groove-flat` and `.slider-groove-flat::before` carry the reference's flat border overrides | `inset-surface` is the shared inset frame (the base of `createInsetSurface`, no shadow) that reproduces `StyledScrollView`'s border and `::before` bevel without its scroll region; the flat colours need selectors the utility set cannot state |
| `Thumb`: `position: relative`, horizontal `height: 32px; width: 18px; top: 2px; transform: translateX(-50%)`, vertical `width: 32px; height: 18px; right: 2px; transform: translateY(-50%)`; default `createBoxStyles()` + `createBorderStyles()` + `&:focus { outline: none }`; flat `createFlatBoxStyles()` + `outline: 2px solid ${theme.flatDark}` + `background: ${theme.flatLight}`; disabled `createHatchedBackground({ mainColor: material, secondaryColor: borderLightest })` | `relative` plus the orientation size/offset/transform utilities; default `createBoxStyles()`, `createBorderStyles()`, `focus:outline-none`; flat `createFlatBoxStyles()`, `bg-flat-light`; disabled adds `createHatchedBackground({ mainColor: 'var(--t-material)', secondaryColor: 'var(--t-border-lightest)' })` → `bg-hatched` | helpers spell the reference's box, bevel, flat box and hatch; `createFlatBoxStyles()` already supplies the flat `outline-2`/`outline-flat-dark` ring; `bg-hatched` reads the theme variables, so the ignored helper arguments match the reference's computed result |
| `Tick`: `display: inline-block; position: absolute`; horizontal `bottom: -6px; height: 6px; transform: translateX(-1px)` with 1px left/right `materialText` borders; vertical `right: -8px; bottom: 0; transform: translateY(1px); width: 6px` with a 2px bottom border; disabled `createDisabledTextStyles()`, `box-shadow: 1px 1px 0px ${materialTextDisabledShadow}`, `border-color: ${materialTextDisabled}` | `absolute inline-block` plus the orientation offset/size/transform utilities; horizontal `bottom-[-6px] h-[6px] border-l border-r`, vertical `bottom-0 right-[-8px] w-[6px] border-b-2`; enabled `border-material-text text-material-text`; disabled `createDisabledTextStyles()` (`text-disabled`), `[box-shadow:1px_1px_0px_var(--t-material-text-disabled-shadow)]`, `border-material-text-disabled` | one utility per declaration; the disabled shadow uses the documented disabled-shadow variable |
| `Mark`: `position: absolute; bottom: 0; left: 0; line-height: 1; font-size: 0.875rem`; vertical `translate(8px, 7px)`, horizontal `translate(-0.5ch, calc(100% + 2px))` | `absolute bottom-0 left-0 text-[0.875rem] leading-none`, `[transform:translate(8px,7px)]` or `[transform:translate(-0.5ch,calc(100%_+_2px))]` | exact transform declarations keep the computed values identical |
| No `aria-valuetext` on the thumb; consumer `aria-valuetext` spread onto the wrapper with the remaining props | `aria-valuetext` destructured from the props and set on the thumb as `ariaValueText ?? (markLabel || undefined)` | the task's accessibility addition in section 3; the suite pins the consumer-wins case |

## 5. Deliberate differences

Two slider cases record a difference. Both are owned by `R95-18` with `computed: []`,
`a11y: false` and `maxDiffRatio: 0`, so the tenth stage passes with **0 unexpected**
differences and **31** cases are recorded in total (R95-13: 9, R95-16: 3, R95-17: 6, R95-18: 2,
R95-21: 6, R95-22: 5).

| Case | Subject | Recorded paths | Surface |
| --- | --- | --- | --- |
| `slider-labels`, `slider-flat` | the wrapper `div` | `root.children[6].attrs.aria-valuetext` | DOM only |

- **`root.children[6].attrs.aria-valuetext` is the task's accessibility addition.** The fork's
  thumb (`role="slider"`, child index 6 after the input, four ticks and the groove) carries
  `aria-valuetext` from a labelled mark whose value equals the current value (`2` → `2°C`),
  while `react95@4.0.0` sets no `aria-valuetext`. The two cases pass labelled marks at value 2,
  which is why both record the path.
- **Nothing paints differently anywhere in the stage.** Both entries have `maxDiffRatio: 0`
  (0 differing pixels on all four pixel themes), no differing computed key across all 59 themes
  and no differing accessibility snapshot (`a11y: false`). The other seven slider cases —
  `slider-default`, `slider-marks`, `slider-step-null`, `slider-disabled`,
  `slider-flat-disabled`, `slider-vertical` and `slider-bounds` — are at parity on every
  surface, all 59 themes included. The reference's missing `aria-valuetext` is the only
  recorded difference.
- **Public-API consequence of the same rule.** A consumer `aria-valuetext` prop now lands on
  the thumb instead of spreading onto the wrapper as it did in the reference. That is a
  deliberate improvement — the value text describes the `role="slider"` element — but the
  harness does not measure it (no visual case passes a consumer `aria-valuetext`); the suite's
  "lets a consumer aria-valuetext win on the thumb, not the wrapper" test pins it.

## 6. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Tenth stage | `STAGES` appends `slider`; `casesFor('slider')` selects the new cases | `layout.mjs` is untouched, so the stage is another 4x5 grid in the same ten-stage layout; every committed baseline for the nine earlier stages still applies |
| `sliderCase` shape | a case carries `props`, `subject: 'slider'` and `owner: 'R95-18'` | the shape is data, not a second renderer: both fixtures consume the same fields |
| The subject is the wrapper `div` | `subject: 'slider'` marks the wrapper, the one element both libraries spread remaining props onto | a case cannot describe a different tree to each side; the cell still screenshots the whole track |
| One tree, two fixtures | `fork/main.jsx` and `reference/main.jsx` both render `<Slider {...entry.props} {...markSubject(entry, 'slider')} />` | the only per-side difference is which library the component comes from |
| Per-case owner | the nine slider cases carry `owner: 'R95-18'` via `sliderCase`; everything else keeps its owner or falls back to `DEFAULT_OWNER` | a difference in a slider case cannot be recorded against the task that owned the comparison |
| No focus case | there is none for the slider stage | the focus ring is a keyboard/pointer state and the visual probe reads the resting subject only; focus is covered by the suite (`slider-focused`, blur teardown, key interactions) |

No normalisation was added or widened. The self-test logic is untouched (its only change is the
A3 comment now reading ten stages) and reports **18** assertions. The nine cases:

| Case | Subject | Props |
| --- | --- | --- |
| `slider-default` | the wrapper | `defaultValue: 30` |
| `slider-marks` | the wrapper | `marks: true, min: 0, max: 6, step: 1, defaultValue: 3` |
| `slider-labels` | the wrapper | labelled marks `0°C/2°C/4°C/6°C`, `min: 0, max: 6, step: 1, defaultValue: 2` |
| `slider-step-null` | the wrapper | `step: null, marks: [{value: 0}, {value: 20}, {value: 30}], defaultValue: 20` |
| `slider-flat` | the wrapper | `variant: 'flat'`, the labelled marks, `min: 0, max: 6, step: 1, defaultValue: 2` |
| `slider-disabled` | the wrapper | `disabled: true, marks: true, min: 0, max: 6, step: 1, defaultValue: 2` |
| `slider-flat-disabled` | the wrapper | `variant: 'flat', disabled: true, marks: true, defaultValue: 2` |
| `slider-vertical` | the wrapper | `orientation: 'vertical', size: '80px', marks: true, min: 0, max: 6, step: 1, defaultValue: 2` |
| `slider-bounds` | the wrapper | `min: 6, max: 108, step: 10, defaultValue: 96` |

The two exception entries are `slider-labels` and `slider-flat`, each with `computed: []`,
`dom: ["root.children[6].attrs.aria-valuetext"]`, `a11y: false` and `maxDiffRatio: 0`; their
justification is section 5's rule. `--record` wrote four new reference images,
`test/visual/baselines/reference/<theme>/slider.png`, so the committed set is **40** stage
images (4 pixel themes x 10 stages) and one determinism session compares **440** cell images
(110 cases x 4 pixel themes) instead of 404. `--record` reported 0.00% for all 36 earlier images
and the 29 earlier exception entries were restored byte-identical before the two slider entries
were added. `test/visual/README.md` was already updated with the tenth stage's counts, its
exception row and the slider paragraph.

## 7. Verification

Every command below exited 0 on the branch head `e0e3360` before this record's commit. The
figures were measured on that tree; this record and the overview it updates add to the measured
diff but change no source.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean, exit 0 (`oxlint src`) |
| `npm run typescript` | clean, 56 src files compiled |
| `npm test` | 20 files, 392 tests (`Slider` 35; the other 357 unchanged) |
| `npm run build` | `dist/index.mjs` 240.11 kB (gzip 49.72), `dist/index.cjs` 146.87 kB (gzip 39.02), `dist/index.css` 118.00 kB (gzip 30.30); 55 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 23 values, 31 types`, `Pending: 67 names (34 values, 33 types)`, self-test PASS |
| `npm run check:package` | PASS, `Consumer types: OK` |
| `npm run check:consumer` | PASS for `cjs` and `esm`, including `PASS cjs rendered Slider` and `PASS esm rendered Slider` |
| `npm run check:migration` | `Progress: 12/28 families migrated`; `Stories (reported separately): 28 files, 16 mention styled-components`; `Specs (reported separately): 39 files, 0 mention styled-components`; `Compiler scope: in sync (56 src files covered)`; `Leakage check PASSED` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run check:visual` | 110 cases, 10 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19; 0 differing computed keys across 0 cases, 45 DOM paths across 28 cases, 2 accessibility cases, 2 of 110 pixel cases; `unexpected: 0`; `resolved: 0`; `known differences: 31 cases recorded (R95-13: 9, R95-16: 3, R95-17: 6, R95-18: 2, R95-21: 6, R95-22: 5)`; PASS |
| `npm run check:visual:self-test` | 18 PASS / 0 FAIL; A1/A2 6490 probe records over 59 themes; A3 440 cell PNGs worst 0 px; A4 440 fork cell PNGs worst 14 px (`blackAndWhite/tooltip/tooltip-top`, inside the 24 px bound); A5 40 stage PNGs worst 0 px; A6 40 committed images worst 0.00% |

The visual row is the tenth stage's run; its report is `test/visual/.out/report.md`, and the
counts quoted above are the ones it prints.

The port moved the family out of the pending list: **22** implementation `.ts`/`.tsx` files
still import `styled-components` (23 before — this port's `Slider.tsx` was the one that
changed). `check:migration` decides by substring, so any occurrence of styled-components
counts; this port's component and specs mention styled-components zero times.

The measured task diff before this record was **21 files, +773/−360** (`git diff --stat
7c1b747..e0e3360`): the Slider component and its barrel, the root export, the suite and the
story, the shared inset groove styles in `components.css`, the manifest and consumer fixture,
the tenth stage with its four reference images and its README, `test/suites.ts`, and the
`component-status`/`tsconfig` entries. This record and the overview it corrects add to that
number.

## 8. Open and follow-ups

- **The inherited `step === null` PageUp/PageDown quirk is preserved.** `newValue` starts at
  `0`, and with `step` falsy the `PageUp`/`PageDown` branches leave it there, so from a
  non-zero value those keys jump to `min` (the clamped `0`). The suite pins the from-zero case
  ("does not move on PageUp/PageDown with marks when step is null") and does not test the
  non-zero case. Changing it would be a behaviour change against the reference.
- **The consumer `aria-valuetext` placement decision.** It now lands on the thumb and no
  longer on the wrapper (section 5). That is deliberate, but a consumer that relied on the
  reference spreading it onto the wrapper gets a different DOM; the decision belongs with the
  1.0 API review, not silently.
- **`size` remains `string | number`, and `aria-label`/other ARIA still land on the wrapper as
  the reference did.** Because the `role="slider"` thumb is the interactive element, an
  `aria-label` passed to `<Slider>` names the wrapper, not the thumb; naming the thumb is not
  possible through the current props. Left as parity for now and needs a decision.
- **No focus case in the visual stage.** The focus ring is a keyboard/pointer state and the
  probe reads the resting subject; the suite covers `slider-focused`, blur teardown and the
  focus-visible path.
- **jsdom does not load Tailwind**, so the disabled `pointer-events` assertion checks the
  wrapper's `pointer-events-none` class rather than a computed style; the visual stage checks
  the computed surface across all 59 themes.
- **R95-26 owns the barrel, the aliases and any `as` decision.** `Slider`, `SliderProps` and
  `SliderOnChangeHandler` are root-exported; the legacy barrel, any aliases pointing at this
  family and the `as` decision stay with R95-26.
- **The branch is committed, not pushed or merged.**
