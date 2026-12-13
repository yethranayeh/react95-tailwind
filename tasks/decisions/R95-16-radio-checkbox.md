# R95-16 Radio and Checkbox — decision record

Date 2026-12-13. Task R95-16. The yardstick is the R95-8 harness, now at 67 cases (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch) over 59 themes, of which 4 are captured as pixels. This
record says what was ported and the contract it keeps, how the shared switch base was rebuilt, the
three reset differences the new stage found, the three differences it recorded as known ones, what
changed in the harness, what the run measures, and what stays open.

Commits, in order:

| Commit | Subject |
| --- | --- |
| `bb48ce9` | feat(controls): port Radio and Checkbox onto a Tailwind SwitchBase |
| `384a173` | test(controls): port the Radio and Checkbox specs |
| `3666893` | fix(controls): paint the switch family like the reference |
| `3403fe5` | test(visual): compare the switch family in a fifth stage |
| `df97c4a` | docs(controls): show Radio and Checkbox with the fork's own components |
| `d68fd85` | test(api): claim the controls family in the surface manifest |

## 1. What was ported and the contract kept

`Radio` and `Checkbox` are rewritten as Tailwind source on a shared base, exported from
`src/Radio/index.ts` and `src/Checkbox/index.ts` and re-exported from the package root. The public
surface is the reference's, not a redesign:

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `Radio` | `checked`, `className`, `disabled` (default `false`), `label` (default `''`), `name`, `onChange`, `style`, `value`, `variant` (default `'default'`), plus `InputHTMLAttributes` and `CommonStyledProps` | forwarded to the native `<input type="radio">` | `Radio` |
| `Checkbox` | `checked`, `className`, `defaultChecked` (default `false`), `disabled` (default `false`), `indeterminate` (default `false`), `label` (default `''`), `name`, `onChange` (default a no-op), `style`, `value`, `variant` (default `'default'`), plus `InputHTMLAttributes` | forwarded to the native `<input type="checkbox">` | `Checkbox` |

- **DOM order is the reference's.** Both render one `<label>` root holding a native input, the
  painted box and the label text; `Radio` puts the box first, then the input, then the text, and
  `Checkbox` puts the input first, then the box with its icon, then the text. The suites assert the
  tree; the harness's subject is the input inside it.
- **Native input, native behaviour.** The control is a real `<input>` with its own `type`; it is
  invisible (`absolute left-0 m-0 w-5 h-5 opacity-0 z-[-1]`), so clicking the label text drives it
  exactly as it drives the reference. The visible box is a `role="presentation"` div, never the
  control, which is why it can carry the bevel.
- **Keyboard focus paints the reference's ring.** `.switch-input:focus-visible ~ .switch-label-text`
  draws `outline: 2px dotted var(--t-material-text)`, and
  `.switch-input:not(:disabled) ~ .switch-label-text:active` draws the same on press. The fork spells
  it `:focus-visible` where the reference spells `:focus`, which is R95-10's convention: a mouse
  click must not paint the ring. The ring lives in `components.css` because the reference nests the
  rule inside `LabelText`, which a utility cannot reach across siblings.
- **`disabled` disables without dropping the control.** It sets `disabled` and `readOnly`, passes
  `onChange: undefined`, marks the label `cursor-auto` with `text-disabled`, paints the box
  `bg-material` (or `bg-flat-light` on the flat variant) and gives the icon the disabled colour. The
  suites click a disabled control and prove the handler stays silent, and that removing the prop
  restores it.
- **`checked` drives the control, as in the reference.** `Radio` is driven only by `checked`.
  `Checkbox` accepts `checked` or `defaultChecked` through `useControlledOrUncontrolled`, so an
  uncontrolled box keeps its own state; both suites assert the click path and the controlled path.
- **`indeterminate` is the native DOM property.** React never writes it, so `bb48ce9` synchronises
  it in an effect through a ref merged with `useForkRef`: toggling the prop on writes
  `input.indeterminate = true` and toggling it off writes `false`. `data-indeterminate` is set on
  the input as well, and the icon swaps between the checkmark and the mixed hatch. The suite asserts
  the DOM property in both directions and asserts that the attribute is not used, because an
  `indeterminate` attribute would paint nothing.
- **`className` is merged last** through `cn` on the label, so a consumer class wins over the
  component's own, and `style` is the label's. `$disabled` is consumed by the label and never
  reaches the DOM; the suite checks that too.
- **The label text is optional.** It is rendered only when `label` is truthy, so an empty `label`
  leaves no empty text node — the reference behaves the same, and both suites assert it.

The inherited suites asserted styled-components output through `renderWithTheme` and
jest-styled-components; `384a173` replaced them with plain `render` and tests of the contract above.
The class assertions that replaced style rules test the contract, not the paint: the harness owns
the paint. Coverage added on top of the inherited cases: the label association and the click path,
focusability, controlled and uncontrolled `onChange`, a named radio group keeping exactly one
checked, `value` in the submitted `FormData`, the ref on the input and going null on unmount,
`className` merged after the component's classes, `style` on the label, the presentation element on
both variants, and — on `Checkbox` only — `defaultChecked`, the native `indeterminate` property in
both directions, and the flat box having no inset bevel. `Radio` goes from 6 to 20 tests,
`Checkbox` from 10 to 22; both moved from `pendingSuites` to `portedSuites`.

The stories (`df97c4a`) imported the published package, styled-components and `@storybook/react`,
none of which the fork resolves. They now import from `src` and the fork's own `GroupBox`, `Window`
and `WindowContent`; the decorators are plain inline styles on the `--t-*` variables, and the old
`#cutout` wrapper is a plain div with an inline style. Titles, story names, copy and markup are
unchanged.

### SwitchBase is no longer bare tag names

`src/common/SwitchBase.ts` exported three strings — `StyledInput = 'input'`, `StyledLabel =
'label'`, `LabelText = 'span'` — because the pending Radio and Checkbox passed them to
styled-components as the element to style. They have no meaning without a styled template, so
`bb48ce9` replaced the file with `src/common/SwitchBase.tsx`, which exports forwardRef components
and the shared `size`:

| Export | What it is |
| --- | --- |
| `size = 20` | the reference's control box size, shared by Radio, Checkbox and, later, TreeView |
| `StyledInput` | the hidden native input: the classes above plus the `.switch-input` hook; `className` merged last, every other prop forwarded, ref to the `<input>` |
| `StyledLabel` | the `<label>`: the shared label classes, `$disabled` consumed to pick `cursor-pointer text-material-text` or `cursor-auto text-disabled`; `className` merged last, `style` and the rest forwarded, ref to the `<label>` |
| `LabelText` | the `<span>` beside the box: `inline-block leading-none p-[2px]` plus the `.switch-label-text` hook; ref, `className` and the rest forwarded |

They stay composable on purpose: R95-24 (`TreeView`) renders the same input, label and text in the
same three roles, so it composes these components rather than restating their classes. The
reference's fourth rule — a label inside a `StyledMenuListItem` resets its margin and height and
inverts the colour on hover — is deliberately **not** ported here: there is no `MenuListItem` class
hook yet, and that rule belongs to R95-13, which owns the menu family.

## 2. Implementation map

| Part | What it paints | Where |
| --- | --- | --- |
| `Radio` label | `inline-flex items-center relative my-[8px] select-none text-[1rem]`, `cursor-pointer text-material-text` or, disabled, `cursor-auto text-disabled` | `SwitchBase.tsx` |
| `Radio` default box | `createInsetSurface({ shadow: false })` — the shared `inset-surface` frame without its shadow — then `w-5 h-5 flex items-center justify-around mr-2`, `[border-radius:50%]`, a round `::before`, and `bg-canvas` / `bg-material` when disabled | `Radio.tsx` |
| `Radio` flat box | `createFlatBoxStyles()` with `outline-none` (the reference cancels it), a 2px `flat-dark` `::before` ring at `calc(100% - 4px)` with `before:box-content`, round corners, `bg-flat-light` when disabled | `Radio.tsx` |
| `Radio` dot | `absolute top-1/2 left-1/2 w-[6px] h-[6px] [border-radius:50%] [transform:translate(-50%,-50%)]`, `bg-checkmark` or `bg-checkmark-disabled` | `Radio.tsx` |
| `Checkbox` default box | the same `inset-surface` frame and flex box, square corners, `bg-canvas` / `bg-material` when disabled | `Checkbox.tsx` |
| `Checkbox` flat box | built from scratch, as the reference does: `relative box-border w-4 h-4 border-2 border-flat-dark`, no pseudo-element, `bg-canvas` / `bg-flat-light` when disabled | `Checkbox.tsx` |
| `Checkbox` checkmark | a full-size span whose `::after` is a `3x7` box with only its right and bottom `3px` borders, `box-content`, `[transform:translate(-50%,-50%)_rotate(45deg)]`, in `checkmark` / `checkmark-disabled` | `Checkbox.tsx` |
| `Checkbox` mixed icon | a full-size span whose `::after` is the reference's two 45deg gradients over a 4px tile at `(0 0, 2px 2px)`, coloured by `--w95-hatch-color` set on the span from `--t-checkmark` / `--t-checkmark-disabled` | `Checkbox.tsx` |
| The hatched texture in a `::after` | `bg-hatched` lives in `@layer components`, so the `after:` variant cannot reach it; the two gradients are spelled out on the icon instead | `Checkbox.tsx` |
| The hidden input | `absolute left-0 m-0 w-5 h-5 opacity-0 z-[-1] [font:revert] [color:revert]` | `SwitchBase.tsx` |
| The focus ring | `.switch-input:focus-visible ~ .switch-label-text` and `.switch-input:not(:disabled) ~ .switch-label-text:active` → `outline: 2px dotted var(--t-material-text)`, no `outline-offset` | `components.css` |

## 3. What the fifth stage found

Three differences, all in paint, none of them a component decision: each is a reset difference the
new stage could see because the switch family paints form controls. `3666893` fixed all three.

| Symptom | Cause | Fix | Where |
| --- | --- | --- | --- |
| The checkmark drew 65px smaller and off centre in every checked case | preflight sets `box-sizing: border-box`; the reference's reset does not, so its `::after` is a `3x7` box with the 3px borders added, while the fork's `3x7` was the total, and `translate(-50%,-50%)` then centred the smaller box | `after:box-content` on the checkmark, as the flat radio box already does for its `::before` ring | `Checkbox.tsx` |
| The focus ring sat 4px inside the label text — 136px on `radio-focus`, 200px on `checkbox-focus` | the fork's sibling rule carried `outline-offset: -4px`; the reference's `focusOutline` sets no offset, so its ring sits outside the span's border box | the offset was dropped | `components.css` |
| The hidden input computed the label's `font-family`, `font-size`, `line-height` and `color` in all 15 cases and all 59 themes | preflight's `font: inherit` and `color: inherit` on form controls; the reference's `StyledInput` declares neither, so it keeps the UA control font and colour | `[font:revert] [color:revert]` on `StyledInput` | `SwitchBase.tsx` |

The `font`/`color` rollback paints nothing, because the input is invisible; the other two are what
the pixel surface sees, the checkmark's size and the ring's position offset. All three follow the
rule the earlier stages set — a reset difference is fixed where it is caused, by rolling the
property back to what the reference computes (`revert`) or by spelling the reference's box model,
never by widening a probe.

## 4. Deliberate differences

Three differences remain and are recorded in `test/visual/baselines/exceptions.json`, all with
`owner: 'R95-16'`, so the fifth stage passes with **0 unexpected** differences. Two are pixel-only
and one is accessibility-only; none of them paints the box differently from the reference.

| Case | Surface | What differs |
| --- | --- | --- |
| `radio-focus` | pixels, 136px (0.6%) | the reference's focus ring on the label text keeps the colour of the last theme whose rule was first generated, not the current one |
| `checkbox-focus` | pixels, 200px (0.9%) | the same cause, on the wider label text |
| `checkbox-indeterminate` | accessibility | Chromium reports the fork's input as `checked=mixed`; the reference's input stays unchecked while its icon shows the mixed state |

**Why the focus ring differs in colour.** The reference's ring is `outline: 2px dotted
theme.materialText`, emitted with component-id selectors (`.sc-input:focus ~ .sc-label`). Every
theme's copy of that selector matches every rendered switch, so styled-components' rule-text dedupe
collapses them to one per unique text and the last newly added copy wins: after the harness's
59-theme runtime sweep that is violetDark, `rgb(197, 126, 206)`, not the current theme's
`materialText`. The reference therefore paints the wrong ring colour after any runtime theme switch.
The fork reads `var(--t-material-text)` and paints the current theme. Style, width, offset and
geometry match in all 59 themes, and the computed surface reports 0 differing keys on both cases:
only the painted colour is left, which is exactly what the pixel surface exists to show. Recording
it rather than importing the reference's bug is the decision.

**Why the indeterminate box differs in accessibility.** The task requires the native property, the
spec asserts it in both directions, and the reference never sets it — it passes only
`data-indeterminate` and lets the icon carry the state. So the fork's accessibility tree says
`checked=mixed` and the reference's says unchecked. Nothing paints differently: the pixel surface
and the computed surface both agree, and the boxes are identical.

What else differs is spelling — which class or helper stands in for which reference declaration:

| Reference | Fork | Why |
| --- | --- | --- |
| `styled(StyledScrollView)` with `box-shadow: none` | `createInsetSurface({ shadow: false })` | the shared class is exactly that frame; the shadow is a separate helper argument, so Radio drops it where the reference overrides it |
| the box's `border-radius: 50%` on the element and `::before` | `[border-radius:50%]` and `before:rounded-[50%]` | two properties of one shape; the circle is the only thing Radio adds to the square frame |
| `Icon = styled.span` with `width/height: 6px` | `w-[6px] h-[6px]` on a `role="presentation"` box | literals, because Tailwind only scans classes that appear in source |
| `CheckmarkIcon::after`'s border shorthand | `after:border-[3px] after:border-t-0 after:border-l-0` | the check is two borders of one box, which the shorthand cannot express |
| `createHatchedBackground({ mainColor })` in a nested `::after` | the two gradients spelled on the icon, colour from `--w95-hatch-color` | `bg-hatched` is a component-layer class and an `after:` utility cannot reach it; the variable keeps the disabled variant to one copy |
| `variant`, `disabled`, `indeterminate` as transient props | destructured, never forwarded | `$disabled` never reached the DOM in the reference either; `data-indeterminate` is the one attribute both libraries set |

## 5. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Fifth stage | `STAGES` is `frame`, `button`, `window`, `form`, `switch`; a switch case carries `component`, `subject`, `props`, `label` and `focus`, and both fixtures build the identical tree from that data | `layout.mjs` is untouched, so every committed Frame, Button, Window and Form baseline still applies and each switch cell takes a slot in the same 4x5 grid |
| The subject is the native input | a switch case's `subject` is `'input'`, and both fixtures pass `data-subject=""` to the component, which both libraries spread onto the hidden input | the computed surface reads the element whose classes and reset behaviour the port changed; the accessibility cell is per case and reads the whole tree; pixels cover the visible box and the label, which the input does not paint |
| A leaf subject | the DOM tree rooted at the input has no children, so the DOM surface compares that one node | it is expected, not a gap: the box and the text are siblings of the input in both libraries, so the input is a leaf on both sides and the pixel surface covers what they paint |
| Per-case owner | the fifteen switch cases carry `owner: 'R95-16'`; everything else keeps its owner or falls back to `DEFAULT_OWNER = 'R95-6'` | a difference in a switch case can no longer be recorded against the task that owned the comparison |
| Two focus cases | `radio-focus` and `checkbox-focus` drive the existing focus protocol | focus is per document, so each side is focused, asserted to match `:focus-visible`, screenshotted and blurred on its own; no caret is involved here, so the pixel surface stays deterministic |

No normalisation was added or widened. The self-test is still **16** assertions (A1–A6, B1–B4,
C1–C2, D1–D4). The fifteen cases:

| Case | Subject | Tree / props |
| --- | --- | --- |
| `radio-unchecked` | the native `input` | no props, label `Radio` |
| `radio-checked` | the native `input` | `checked: true` |
| `radio-disabled` | the native `input` | `disabled: true` |
| `radio-checked-disabled` | the native `input` | `checked: true`, `disabled: true` |
| `radio-flat` | the native `input` | `variant: 'flat'` |
| `radio-flat-checked` | the native `input` | `variant: 'flat'`, `checked: true` |
| `radio-focus` | the native `input` | no props, focused |
| `checkbox-unchecked` | the native `input` | no props, label `Checkbox` |
| `checkbox-checked` | the native `input` | `checked: true`, `readOnly: true` |
| `checkbox-indeterminate` | the native `input` | `indeterminate: true` |
| `checkbox-disabled` | the native `input` | `disabled: true` |
| `checkbox-checked-disabled` | the native `input` | `checked: true`, `readOnly: true`, `disabled: true` |
| `checkbox-flat` | the native `input` | `variant: 'flat'` |
| `checkbox-flat-checked` | the native `input` | `variant: 'flat'`, `checked: true`, `readOnly: true` |
| `checkbox-focus` | the native `input` | no props, focused |

The checked cases also pass `readOnly: true`: nothing is clicked during capture, so the state each
case renders is the state it measures.

The stage added four reference images, `test/visual/baselines/reference/<theme>/switch.png`, so the
committed set is **20** stage images (4 pixel themes x 5 stages), and one determinism session now
compares **268** cell images (67 cases x 4 pixel themes) instead of 208.

## 6. Verification

Run on `d68fd85`, in order; every command exited 0.

| Command | What it printed |
| --- | --- |
| `npm test` | 11 files, 140 tests passed (`Radio` 20, `Checkbox` 22) |
| `npm run check:migration` | `Progress: 7/28 families migrated`; `Stories (reported separately): 28 files, 21 mention styled-components`; `Specs (reported separately): 39 files, 0`; `Compiler scope: in sync (35 src files covered)`; `Leakage check PASSED` |
| `npm run build` | `dist/index.mjs` 171.65 kB (gzip 29.72), `dist/index.cjs` 101.25 kB (gzip 23.16), `dist/index.css` 108.86 kB (gzip 28.80); 34 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 14 values, 21 types`, `Pending: 86 names (43 values, 43 types)`, self-test PASS |
| `npm run check:package` | PASS |
| `npm run check:consumer` | PASS for `cjs` and `esm`, including `rendered Radio and Checkbox` |
| `npm run lint` | clean |
| `npm run typescript` | clean, no output; the program is the 35 `src` files `check:migration` reports as covered |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run check:visual` | `VISUAL: 67 cases, 5 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19`; 0 differing computed keys, 0 DOM paths, 1 accessibility case, 2 of 67 pixel cases; `unexpected: 0`; `known differences: 3 cases recorded (R95-16: 3)`; `VISUAL: PASS` |
| `npm run check:visual:self-test` | `SELF-TEST: 16 PASS, 0 FAIL`; 268 reference cell PNGs and 20 stage PNGs byte-identical across two fresh sessions; fork worst 0 px; committed images worst drift 0.00% |

The two visual rows are the run at `d68fd85`, which is what `test/visual/.out/report.md` holds at
this commit; the four switch reference images were recorded in `3403fe5`.

The port moved the family out of the pending list: **30** implementation `.ts`/`.tsx` files still
import `styled-components` (32 before). One note on `check:migration`: it decides by substring, so
any occurrence of the word in a file counts — the comments this port wrote spell out
"styled-components" only where the sentence is about the reference.

## 7. Open and follow-ups

- **R95-13 owns the label-context rule.** The reference resets a switch label inside a
  `StyledMenuListItem` (`margin: 0; height: 100%`, inverted colour on hover). There is no
  `MenuListItem` class hook yet, so the rule is absent and no case covers it; when R95-13 lands the
  hook, the rule belongs on that family's side of the composition, not in `SwitchBase`.
- **R95-24 reuses the primitives.** `TreeView` composes `StyledInput`, `StyledLabel` and
  `LabelText` and imports `size` from `SwitchBase`; nothing here should need to move for it, and a
  change to the label's margin or the input's stacking would move TreeView too.
- **R95-26 owns the barrel.** `Radio`, `Checkbox`, `RadioProps` and `CheckboxProps` are
  root-exported; the other 21 families are not, and the legacy aliases are its decision.
- **The three exceptions are this task's to retire.** If a later R95-8 change makes the reference
  paint the current theme's ring — or stops comparing its accessibility tree — a recorded entry
  turns into a "resolved exception to remove" line; `--record` rewrites the file at parity. None of
  the three is a tolerance for a regression: the computed and DOM surfaces on those cases are still
  exact.
- **The measured task diff before this record** was 26 files, +922/−404, including the two specs,
  the two stories, the switch cases, the four reference images, the manifest and the consumer
  fixture's Radio/Checkbox render.
