# R95-19 NumberInput and ColorInput — decision record

Date 2026-12-15. Task R95-19. The yardstick is the R95-8 harness, now at 162 cases (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip, 9 Slider,
9 TreeView, 11 Primitives, 9 Toolbar and AppBar, 9 Table and ScrollView and 14 Inputs) over 59
themes, of which 4 are captured as pixels. This record says what was ported and the contract it
keeps, how the reference's styles were rebuilt, what the fifteenth stage found, how the fork
spells the reference, what changed in the harness, what the run measures, and what stays open.

Commits, in order:

| Commit | Subject |
| --- | --- |
| `951f237` | feat(input): port NumberInput and ColorInput to Tailwind |
| `c697387` | test(input): port the NumberInput and ColorInput suites |
| `0abc9e2` | docs(input): show NumberInput and ColorInput with the fork's own components |
| `de20bde` | build(api): claim NumberInput and ColorInput in the surface |
| `0ae30b7` | fix(input): keep the NumberInput steppers at their reference size |
| `b2cb1da` | fix(input): type the stepper disabled flag |
| `d3e10ee` | fix(input): restore the reference reset on the input surfaces |
| `b0be2ac` | test(visual): compare NumberInput and ColorInput in a fifteenth stage |

## 1. What was ported and the contract kept

`NumberInput` and `ColorInput` are rewritten as Tailwind source, exported from
`src/NumberInput/index.ts` and `src/ColorInput/index.ts` and re-exported from the package root
(`de20bde`). The public surface is the reference's, not a redesign:

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `NumberInput` | `className`, `defaultValue`, `disabled` (default `false`), `max`, `min`, `readOnly`, `step` (default `1`), `onChange?: (value: number) => void`, `style`, `value`, `variant` (default `'default'`), `width`, plus `CommonStyledProps`; `onBlur` and any other remaining prop pass through `otherProps` to the wrapper | forwarded to the native `input` | `NumberInput` |
| `ColorInput` | `defaultValue`, `disabled` (default `false`), `onChange?: React.ChangeEventHandler<HTMLInputElement>` (default `noOp`), `value`, `variant` (default `'default'`), plus `Omit<React.InputHTMLAttributes<HTMLInputElement>, 'defaultValue' \| 'disabled' \| 'onChange' \| 'value'>` and `CommonStyledProps` | forwarded to the native `input[type=color]` | `ColorInput` |

- **NumberInput composes TextInput and two steppers.** `TextInput` receives `type='number'`,
  `fullWidth`, `variant`, `disabled`, `readOnly` and the ref to the native input. Two `Button`s
  (`variant` `'raised'` on default, `'flat'` on flat) carry the increment and decrement arrows.
  The `min`/`max`/`step` clamping and the `toFixed(2)` rounding stay the reference's; both steppers
  are disabled when `disabled || readOnly`; blur calls `onChange` with the current value;
  remaining props, `className` and `style` spread onto the wrapper `div`, and `width` goes
  through `getSize` (or `auto` when absent). The value flows through
  `useControlledOrUncontrolled`, so controlled and uncontrolled use both work.
- **ColorInput composes the fork's Button as a div.** The trigger is `Button` with `as='div'`,
  `variant`, `size='md'` and `pl-[8px]`. Inside it are one native `input[type=color]` (absolute,
  `opacity: 0`, `z-index: 1`, the only tab stop and the ref target; its `onChange`, `readOnly`,
  `disabled` and `value` are wired, with `'#008080'` as the value fallback, and its remaining
  input props spread last), a 35x19 preview box (2px border in `materialText` or
  `materialTextDisabled`, with the disabled drop-shadow), the `Separator` (vertical, 21px,
  relative) only in the default variant, and a 6px chevron. The preview's `role` is
  `presentation`.
- **`StyledColorInput` stays absent** (`tasks/decisions/R95-9-api-inventory.md` section 4):
  `className`, `style` and all other input props reach the native input, which is what gets
  styled.
- **The task-mandated accessibility additions.** Both steppers get an explicit `type='button'`
  and `aria-label` `'Increment value'` / `'Decrement value'` (the reference leaves them
  unlabelled). The ColorInput native input defaults to `aria-label='Color'` unless the caller
  passes `aria-label` or `aria-labelledby`, and remains the single keyboard path: the trigger is
  a `div`, not focusable. The consequence for a consumer who wraps the control in a `<label>` is
  that the default `aria-label` wins; callers should pass `aria-label` or `aria-labelledby`.
- **The suites were ported to plain Vitest and Testing Library (`c697387`).** The inherited
  styled-components assertions were replaced with plain `render` tests of the contract above and
  the new semantics: both steppers' accessible names and `type='button'`, the form-submit
  behaviour of the steppers, ref forwarding, the ColorInput default and caller labels, the single
  tab stop, the preview and focus-ring identity hooks, and the value fallback. Both paths moved
  from `pendingSuites` to `portedSuites` in `test/suites.ts`, and their `src` entries left the
  `tsconfig.json` excludes.
- **The stories use the fork's components (`0abc9e2`).** Both stories import from `src` and the
  fork's own components instead of the published package and styled-components; `.storybook/main.ts`
  registers both story files, and titles, story names, copy and markup are unchanged.
- **The surface commit (`de20bde`) claimed the family.** `scripts/component-status.json` moves
  `ColorInput` and `NumberInput` to migrated and leaves `Counter`, `DatePicker` and `ProgressBar`
  pending; `scripts/api-surface.json` marks both values and props types supported and narrows the
  R95-26 pending entry to `Progress`/`ProgressProps`; `scripts/check-consumer.mjs` smoke-renders
  both on `cjs` and `esm` and adds `NumberField` → `NumberInput` to the legacy alias check;
  `scripts/check-migration.mjs` stops blocking `src/legacy/NumberField.tsx`; `src/index.ts`
  re-exports both family barrels, and `src/legacy/index.ts` root-exports `NumberField` and
  `NumberFieldProps`.

## 2. Implementation map

| Part | What it paints | Where |
| --- | --- | --- |
| `NumberInput` wrapper | `inline-flex items-center box-content`; `style` merges `style` with `width` from `getSize(width)` (or `auto`); `className` and the remaining props spread on it; `box-content` matches the reference's unset box-sizing | `NumberInput.tsx` |
| `NumberInput` field | `TextInput` with `type='number'`, `fullWidth`, `variant`, `disabled`, `readOnly`, ref to the native input, `onChange` and `onBlur` wiring | `NumberInput.tsx` |
| `NumberInput` steppers | two `Button`s with `type='button'`, the increment/decrement `aria-label`s, `variant` `raised` or `flat`, `disabled={disabled || readOnly}`, `onClick` steppers, and the inline `stepperButtonStyle`: `width: 30px`, `padding: 0`, `minHeight: 0`, `flexShrink: 0`, height `50%` or `calc(50% - 1px)` on flat | `NumberInput.tsx` |
| `NumberInput` stepper column | `flex flex-col flex-nowrap justify-between`, `h-[36px] ml-[2px]` on default or `h-[calc(36px_-_4px)]` on flat | `NumberInput.tsx` |
| `NumberInput` arrows | `iconClasses`: zero-size inline-block `w-0 h-0 border-x-[4px] border-x-transparent` with `border-b-[4px]` (increment) or `border-t-[4px]` (decrement), `material-text` or `material-text-disabled`, and the disabled `drop-shadow(1px 1px 0px var(--t-material-text-disabled-shadow))` | `NumberInput.tsx` |
| `ColorInput` trigger | `Button as='div'` with `variant`, `size='md'`, `pl-[8px]`, and `bg-canvas` forced on the flat variant | `ColorInput.tsx` |
| `ColorInput` native input | `box-border w-full h-full absolute left-0 top-0 opacity-0 z-[1] cursor-pointer disabled:cursor-default` plus `.colorinput-field`; `onChange`, `readOnly`, `disabled`, `value` (fallback `'#008080'`), `type='color'`, ref, resolved `aria-label`, merged `className`/`style`, then `otherProps` spread last | `ColorInput.tsx` |
| `ColorInput` preview | `box-border h-[19px] inline-block w-[35px] mr-[5px] border-2`, border `material-text` or `material-text-disabled` with the disabled drop-shadow, `.colorinput-preview` identity hook, inline `background: color`, `role='presentation'` | `ColorInput.tsx` |
| `ColorInput` separator | `Separator` with `orientation='vertical'`, `size={21}`, `className='relative top-0'`, rendered only when `variant === 'default'` | `ColorInput.tsx` |
| `ColorInput` chevron | `w-0 h-0 inline-block ml-[6px] border-x-[6px] border-x-transparent border-t-[6px]` with the text/disabled colour and drop-shadow; hit area from `after:content-[''] after:box-border after:absolute after:right-[8px] after:w-[16px] after:h-[19px]`, `after:top-[6px]` flat / `after:top-[8px]` default | `ColorInput.tsx` |
| `.colorinput-field` reset | unlayered `font: revert; color: revert; background-color: revert; border: revert; padding: revert` | `components.css` |
| ColorInput focus ring | `@layer components` rule `.colorinput-field:focus:not(:active) + .colorinput-preview::after`: absolute `100%` box with `outline: 2px dotted var(--t-material-text)` and `outline-offset: -8px` | `components.css` |

The two `.colorinput-*` classes are identity hooks that paint nothing themselves: the reset and
the sibling focus ring are the rules that use them.

## 3. What the fifteenth stage found

The `inputs` stage surfaced four findings, three reset/parity differences fixed in the components
and one reference-cascade artifact recorded as a known difference.

| Symptom | Cause | Fix | Where |
| --- | --- | --- | --- |
| `NumberInput`'s wrapper computed `border-box` against the reference's `content-box` | the reference wrapper declares no `box-sizing`, so it computes `content-box`; preflight's universal `border-box` reports the painted box instead | `box-content` on the wrapper | `NumberInput.tsx` |
| `ColorInput`'s native input had lost Chromium's UA styling (background `rgb(239, 239, 239)` and disabled `rgba(..., 0.3)`, `1px solid` border, `fieldtext` / disabled `rgba(16, 16, 16, 0.3)` colour, `1px 2px` padding, Arial `13.3333px`) | preflight resets form controls; the reference leaves the input untouched | unlayered `.colorinput-field { font/color/background-color/border/padding: revert }` | `components.css` |
| `color-input-disabled-flat` painted 1660 px (6.92%) on original, blackAndWhite and blue, and was under the floor on candy | the reference's Trigger is `styled(StyledButton)`, which never receives Button's `$disabled`, so its flat box keeps `canvas` instead of `flatLight` | the fork forces `bg-canvas` on the flat trigger | `ColorInput.tsx` |
| `number-input-disabled`, `number-input-disabled-flat` and `number-input-readonly` kept 33/24/27/36 px (0.10–0.15%, with disabled-flat 33/33/27/36) | the reference fixture's styled-components emits its disabled-arrow rules without a theme scope, so after the 59-theme sweep the last generated copy (wmii: `rgb(145, 148, 75)`, shadow `rgb(224, 225, 198)`) beats the current theme; fork and reference are byte-identical in a single-theme session | recorded as a reference-cascade artifact, the same class as `checkbox-focus` under R95-16, max 0.2% | `test/visual/baselines/exceptions.json` |

The fourth entry is the only one that stays in the exception file for paint: it is a fixture
cascade effect, not a component difference, and the first three were corrected in the fork rather
than tolerated in the probe.

## 4. Deliberate differences

The two aria-label families are the contract's accessible names, recorded with `owner: 'R95-19'`,
`computed: []` and `maxDiffRatio: 0` (except the three disabled/readonly NumberInput cases, which
also carry the 0.2% reference-cascade pixel maximum). They account for **20 DOM paths across 13
of the 14 cases** and **14 accessibility snapshots**:

| Case family | Subject | Recorded paths | Surfaces |
| --- | --- | --- | --- |
| `number-input-default`, `number-input-step`, `number-input-flat`, `number-input-auto-width` | the wrapper `div` | 2 paths each — `root.children[1].children[0].attrs.aria-label` and `root.children[1].children[1].attrs.aria-label` | DOM and accessibility |
| `number-input-disabled`, `number-input-disabled-flat`, `number-input-readonly` | the wrapper `div` | the same 2 paths each, plus the reference-cascade pixel difference (`maxDiffRatio: 0.002`) | DOM, accessibility and pixels |
| `color-input-default`, `color-input-value`, `color-input-flat`, `color-input-disabled`, `color-input-disabled-flat`, `color-input-focus` | the native `input[type=color]` | 1 path each — `root.attrs.aria-label` | DOM and accessibility |
| `color-input-labelled` | the native `input[type=color]` | 0 paths (the caller's `aria-label="Accent color"` is spread on both sides) | accessibility only |

**Why the DOM paths differ.** The fork's steppers carry `aria-label="Increment value"` and
`"Decrement value"` and the native colour input defaults to `aria-label="Color"`, while
`react95@4.0.0` leaves both controls unlabelled. Chromium exposes those names, which is why all
fourteen input cases record an accessibility difference. The `color-input-focus` case has a
pixel-parity focus ring on both sides; `color-input-disabled-flat` now paints like the reference.

Nothing else paints differently. What differs in spelling is:

| Reference declaration | Fork spelling | Why |
| --- | --- | --- |
| `NumberInput` wrapper with no `box-sizing` declaration | `box-content` on the wrapper | preflight makes the universal box `border-box`, which changes the computed box model |
| stepper `styled(Button)` overrides (`width: 30px`, `padding: 0`, `min-height: 0`, `flex-shrink: 0`, `height: 50%` / `calc(50% - 1px)`) | inline `stepperButtonStyle` | Tailwind emits `min-h-0` and `p-0` before Button's own `min-h-[36px]` and `px-[10px]`, so the utilities would lose the cascade; the reference sets them unconditionally |
| `ColorPreview`'s `background: color` and wrapper `width: getSize(width)` | inline `style` values | the same cascade order (`style` wins over the utilities), and the width/colour are computed per render |
| `StyledColorInput` and `ColorPreview` as styled components | `.colorinput-field` and `.colorinput-preview` identity hooks | the identity classes paint nothing themselves; they name the reset target and the sibling focus-ring selector |
| `StyledColorInput:focus:not(:active) + &:after` with `focusOutline` and `outline-offset: -8px` | `@layer components` rule in `components.css` | Tailwind variants cannot express a sibling pseudo-element relation |
| `ChevronIcon:after` hit area (`16x19`, right `8px`, top `6px` flat / `8px` default) | `after:*` utilities on the chevron | one arbitrary utility per declaration |
| `Trigger` = `styled(StyledButton)` with `padding-left: 8px` | `Button as='div'` with `pl-[8px]` and `bg-canvas` on flat | the reference's Trigger never receives Button's `$disabled`, so the flat trigger keeps `canvas` when disabled |
| `variant`, `disabled`, `readOnly`, `step`, `width` as transient props | destructured, not forwarded | they never reached the DOM in the reference either |

There is no two-ring declaration in these components; the ColorInput focus ring is a single
dotted outline rule as above, so no arbitrary `box-shadow` substitution applies here.

## 5. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Fifteenth stage | `STAGES` appends `inputs`; the 14 input cases are split 7 `NumberInput` and 7 `ColorInput`, each `owner: 'R95-19'` | `layout.mjs` is untouched, so every committed baseline for the earlier 14 stages still applies and the new stage is another 4x5 grid in the same layout |
| `inputsCase` shape | a case carries `component`, `subject`, `props` and optional `focus` | the shape is data, not a second renderer: both fixtures consume the same fields and render the same tree |
| Subject inside the component | NumberInput's subject is the wrapper `div` both libraries spread props onto; ColorInput's subject is the native `input[type=color]` | the four surfaces read the element that paints and carries the prop spread; `data-subject` is forwarded to that element |
| Per-case owner | the fourteen input cases carry `owner: 'R95-19'`; everything else keeps its earlier owner or the `DEFAULT_OWNER = 'R95-6'` fallback | a difference in an input case cannot be recorded against the task that owned the comparison |
| No focus case for NumberInput | there is none for NumberInput; ColorInput has `color-input-focus` | the NumberInput wrapper is not focusable, and its input focus/caret would be nondeterministic; focus behaviour is covered by the specs |
| No probe normalisation | the probe and comparator are unchanged | all four findings were fixed in the components or recorded as an exception; the self-test still reports 18 assertions |

The stage added four reference images, `test/visual/baselines/reference/<theme>/inputs.png` for
`original`, `blackAndWhite`, `blue` and `candy`, so the committed set is **60** images (4 pixel
themes x 15 stages) and one determinism session now compares **648** cell images (162 cases x 4
pixel themes). `exceptions.json` goes from 50 to **64** entries; R95-19 owns 14 of them. The
fourteen cases:

| Case | Component | Props |
| --- | --- | --- |
| `number-input-default` | `NumberInput` | `defaultValue: 3`, `width: 130` |
| `number-input-step` | `NumberInput` | `defaultValue: 1.5`, `step: 1.5`, `min: 1.5`, `max: 9`, `width: 130` |
| `number-input-flat` | `NumberInput` | `variant: 'flat'`, `defaultValue: 1995`, `width: 130` |
| `number-input-disabled` | `NumberInput` | `disabled: true`, `defaultValue: 2020`, `width: 130` |
| `number-input-disabled-flat` | `NumberInput` | `variant: 'flat'`, `disabled: true`, `defaultValue: 2020`, `width: 130` |
| `number-input-readonly` | `NumberInput` | `readOnly: true`, `value: 42`, `width: 130` |
| `number-input-auto-width` | `NumberInput` | `defaultValue: 10` |
| `color-input-default` | `ColorInput` | `defaultValue: '#00f'` |
| `color-input-value` | `ColorInput` | `defaultValue: '#f0f0dd'` |
| `color-input-flat` | `ColorInput` | `variant: 'flat'`, `defaultValue: '#00f'` |
| `color-input-disabled` | `ColorInput` | `disabled: true`, `defaultValue: '#00f'` |
| `color-input-disabled-flat` | `ColorInput` | `variant: 'flat'`, `disabled: true`, `defaultValue: '#00f'` |
| `color-input-focus` | `ColorInput` | `defaultValue: '#00f'`, focused |
| `color-input-labelled` | `ColorInput` | `'aria-label': 'Accent color'`, `defaultValue: '#008080'` |

`test/visual/README.md` was updated with the fifteenth stage's counts, the new exception rows,
the fifteen-stage layout and the case list. Both fixture entries import `NumberInput` and
`ColorInput` and dispatch the `inputs` stage from the shared case data.

## 6. Verification

Run on this tree at `b0be2ac` (branch `r95-19-number-color-input`, from master `a89107c`), in
order; every command exited 0. This record and the overview and README it updates change no
source.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean |
| `npm run typescript` | clean |
| `npm test` | 38 files, 589 tests |
| `npm run build` | `dist/index.mjs` 209.30 kB (gzip 52.38), `dist/index.cjs` 171.17 kB (gzip 47.94), `dist/index.css` 125.28 kB (gzip 31.48); 100 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 54 values, 61 types`, `Additions: 17 names (4 values, 13 types)`, `Replacements: 4 absent`, `Pending: 8 names (4 values, 4 types)` (R95-23 2/2, R95-25 1/1, R95-26 1/1), PASS and self-test |
| `npm run check:package` | PASS, `Consumer types: OK` |
| `npm run check:consumer` | PASS, including `PASS legacy aliases match their targets in ESM and CJS` and `Consumer smoke test PASSED` |
| `npm run check:migration` | `Progress: 25/28 families migrated`; `Stories (reported separately): 29 files, 3 mention styled-components`; `Specs (reported separately): 39 files, 0 mention styled-components`; `Compiler scope: in sync (101 src files covered)`; `Leakage check PASSED.` |
| `npm run check:themes` | 60 themes up to date |
| `npm run check:theme` | 19 assertions passed |
| `npm run check:visual` | `VISUAL: 162 cases, 15 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19`; computed 0/0; DOM 215 paths across 60 cases; a11y 31 cases; pixels 5 of 162; unexpected 0; resolved 0; known 64 (R95-11: 3, R95-12: 4, R95-13: 9, R95-14: 3, R95-16: 3, R95-17: 6, R95-18: 2, R95-19: 14, R95-21: 6, R95-22: 5, R95-24: 9); within floor 0; PASS |
| `npm run check:visual:self-test` | `SELF-TEST: 18 PASS, 0 FAIL` |
| `npm run build-storybook` | success; `storybook-static/index.json` has 43 entries (new ids `controls-numberinput--default`, `controls-numberinput--flat`, `controls-colorinput--default`, `controls-colorinput--flat`) |

The port moved two families out of the pending list: **4** implementation `.ts`/`.tsx` files
still import `styled-components` (6 before — `src/Counter/Counter.tsx`, `src/Counter/Digit.tsx`,
`src/DatePicker/DatePicker.tsx` and `src/ProgressBar/ProgressBar.tsx`), and the three pending
stories are `Counter.stories.tsx`, `DatePicker.stories.tsx` and `ProgressBar.stories.tsx`.

## 7. Open and follow-ups

- **A wrapping `<label>` needs an explicit name.** ColorInput defaults its native input to
  `aria-label="Color"`, which wins over an ancestor `<label>`'s text. Consumers who wrap the
  control in a `<label>` should pass `aria-label` or `aria-labelledby`; the suite covers both
  caller props.
- **The disabled-stepper pixel entries stay recorded as a reference-cascade artifact.** The
  `number-input-disabled`, `number-input-disabled-flat` and `number-input-readonly` cases keep
  their 0.2% maximum (observed 33/24/27/36 px, disabled-flat 33/33/27/36 px across the four pixel
  themes) because the reference fixture's styled-components rules are not theme-scoped. Fork and
  reference are byte-identical in a single-theme session, and the same class of entry is
  `checkbox-focus` under R95-16.
- **`NumberField` is root-reachable now; `Progress` still waits.** `Progress`/`ProgressProps` stay
  out of the barrel and compiler until R95-23 ports `ProgressBar`; `NumberField` and
  `NumberFieldProps` are exported from the root. `StyledColorInput` stays absent per R95-9
  section 4. R95-26 owns the barrel and any alias decisions.
- **Three pending families remain:** `Counter` and `ProgressBar` (R95-23) and `DatePicker`
  (R95-25). Their three stories and the docs MDX stay out of Storybook discovery.
- **NumberInput has no pixel focus case.** Its wrapper is not focusable, so there is nothing
  deterministic to capture; focus and keyboard behaviour are covered by the `NumberInput` suite.
