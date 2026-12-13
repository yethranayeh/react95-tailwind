# R95-15 TextInput and GroupBox — decision record

Date 2026-12-13. Task R95-15. The yardstick is the R95-8 harness, now at 52 cases (14 Frame,
18 Button, 7 Window, 13 Form) over 59 themes, of which 4 are captured as pixels. This record says
what was ported and the contract it keeps, how the reference's styles were rebuilt, the four reset
differences the new stage found, how the fork spells the reference, what changed in the harness,
what the run measures, and what stays open.

Commits, in order:

| Commit | Subject |
| --- | --- |
| `9ed5ef1` | feat(form): port TextInput and GroupBox to Tailwind |
| `8f91d4f` | test(form): port the TextInput and GroupBox specs |
| `3f65a56` | docs(form): show the form components with the fork's own components |
| `433b597` | test(api): claim the form family in the surface manifest |
| `748651e` | fix(form): paint the inset surface and the placeholder like the reference |
| `be2bd07` | test(visual): compare the form family in a fourth stage |

## 1. What was ported and the contract kept

`TextInput` and `GroupBox` are rewritten as Tailwind source, exported from `src/TextInput/index.ts`
and `src/GroupBox/index.ts` and re-exported from the package root. The public surface is the
reference's, not a redesign:

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `TextInput` | `className`, `disabled` (default `false`), `fullWidth`, `multiline`, `shadow` (default `true`), `style`, `variant` (default `'default'`), plus `InputHTMLAttributes` or, when `multiline: true`, `TextareaHTMLAttributes`, and `CommonStyledProps` | forwarded to the field — `HTMLInputElement` or `HTMLTextAreaElement` | `TextInput` |
| `GroupBox` | `label`, `children`, `disabled` (default `false`), `variant` (default `'default'`), plus `FieldsetHTMLAttributes` and `CommonStyledProps` | forwarded to the root element | `GroupBox` |

- **`multiline` is the discriminant.** A `<textarea>` is rendered iff `multiline: true`; anything
  else, including `undefined`, is an `<input>`. The prop types make the two branches exclusive, so
  `onChange`, `rows` and the rest are typed against the element that is actually rendered.
- **`type` defaults to `text`.** The field takes `otherProps.type ?? 'text'`, which is what the
  reference does; `TextInput.spec.tsx` asserts `type="text"` and no `textarea` on the bare element.
- **`disabled` disables without dropping the value.** It sets `disabled` and `readOnly` on the
  field and passes `onChange: undefined`, so the value is submitted with a form and typing is
  ignored; the suites type into the disabled input and textarea to prove it, and removing the prop
  restores the handler.
- **`shadow` is consumed by the inset surface.** It reaches `createInsetSurface({ shadow })` as
  the `inset-surface-shadow` class and never the DOM. The field's own inner shadow is the
  surface's, not a `box-shadow` utility. The harness's `textinput-no-shadow` case is where that
  paint is measured; the suite does not assert it separately.
- **`as`** replaces the field on `TextInput` (the element that receives the ref and the field
  classes) and the root on `GroupBox` (the fieldset); both keep their classes. The `GroupBox` suite
  renders a custom element to prove the root case.
- **`className` is merged last** through `cn` on the wrapper (`TextInput`) and on the fieldset
  (`GroupBox`), so a consumer class wins over the component's own. `style` is the wrapper's on
  `TextInput`, as it is on the reference's `Wrapper`.
- **The wrapper carries the variant marker.** `data-testid` is `variant-flat` on the flat wrapper
  and `variant-default` everywhere else; the `TextInput` suite asserts both, and the consumer
  fixture checks `variant-default` together with `inset-surface`.
- **Position in the tree:** `TextInput` renders one wrapper `<div>` holding one field element, so
  `data-testid` marks the wrapper and the ref points inside it. `GroupBox` renders the fieldset
  itself, sets `aria-disabled` from `disabled`, and renders a `<legend>` only when `label` is
  truthy — the suite asserts the legend is absent when it is not.

The two inherited suites asserted styled-components output through `renderWithTheme` and
jest-styled-components; `8f91d4f` replaced them with plain `render` and tests of the contract
above. The styled assertions that had no class equivalent were dropped rather than translated
(`toHaveStyleRule('color')` and `toHaveStyleRule('text-shadow')` on the disabled fieldset became
the `text-disabled` class next to the `aria-disabled` check). The `fullWidth` case asserts the
wrapper's `w-full` class instead of a computed width, because jsdom has no Tailwind stylesheet.
Coverage added on top of the inherited cases: controlled typing on both fields, the ref on both
fields and going null on unmount, `disabled` also setting `readOnly` and swallowing changes, `rows`,
FormData from a real submit on both branches, and GroupBox's custom element, `className`, unknown
prop and ref. `TextInput` goes from 11 to 18 tests, `GroupBox` from 5 to 12; both moved from
`pendingSuites` to `portedSuites`.

The stories (`3f65a56`) imported the published package, styled-components and `@storybook/react`,
none of which the fork resolves. They now import from `src`, the decorators are plain inline styles
on the `--t-*` variables, and the two `ScrollView` cut-outs are plain divs. Titles, story names,
copy and markup are unchanged; the `ComponentMeta` import became the plain default export the
Window stories use.

## 2. Implementation map

| Part | What it paints | Where |
| --- | --- | --- |
| `TextInput` wrapper, default | `createInsetSurface({ shadow })` — the shared `inset-surface` (+ `inset-surface-shadow`) frame, then `flex items-center min-h-[36px]`, `w-full` when `fullWidth`, `bg-material` when disabled and `bg-canvas` otherwise | `TextInput.tsx` |
| `TextInput` wrapper, flat | `createFlatBoxStyles()` — `relative box-border inline-block bg-canvas text-material-text border-2 border-canvas outline-2 outline-flat-dark outline-offset-[-4px]` — plus the same flex, min-height and width, and `bg-flat-light` when disabled | `TextInput.tsx` |
| The flat disabled background | the helper has no `$disabled` switch, so the class supplies the reference's `flatLight`; the same pattern as `Button` | `TextInput.tsx` |
| The field | `sharedInputStyles` as utilities: `block box-border w-full h-full outline-none border-none bg-transparent text-[1rem] leading-[normal] min-h-[27px] [font-family:inherit] text-canvas-text` | `TextInput.tsx` |
| The field, per element | `px-[8px]` on the input; `p-[8px] resize-none` plus `createScrollbars(variant)` on the textarea; `createDisabledTextStyles()` (`text-disabled`) when disabled and not flat | `TextInput.tsx` |
| The field identity | `.textinput-field`, next to Button's `.button-layer`, so the unlayered placeholder rule can reach it | `components.css` |
| `.inset-surface` | the StyledScrollView frame without its scroll region: `padding: 2px`, a 2px `--t-border-*` bevel on the element, a second 2px bevel on `::before`, `--shadow-inset-surface` added by `inset-surface-shadow`, and now `box-sizing: content-box` on `::before` | `components.css` |
| `.textinput-field::placeholder` | unlayered `color: revert` | `components.css` |
| `GroupBox` fieldset | `relative box-content border-w95 p-[16px] mt-[8px] text-[1rem] text-material-text`, then `border-border-lightest` (default) or `border-flat-dark`; the default variant's two 1px rings are one arbitrary `box-shadow` over `--t-border-dark`; `text-disabled` when disabled | `GroupBox.tsx` |
| `GroupBox` legend | `flex absolute top-0 left-[8px] px-[8px] text-[1rem]` with `[transform:translateY(calc(-50%_-_2px))]`, `bg-material` (default) or `bg-canvas` (flat) | `GroupBox.tsx` |

## 3. What the fourth stage found

Four differences, all in paint, none of them a component decision: each is a reset difference the
new stage could see because the form family paints form controls.

| Symptom | Cause | Fix | Where |
| --- | --- | --- | --- |
| Every field's text sat at a different baseline, and a `rows: 3` textarea computed 88px against the reference's 70px | the reference's `sharedInputStyles` declares no `line-height`, so its fields compute `normal`; preflight's `font: inherit` on form controls passed the document's `1.5` straight through | `leading-[normal]` on the field | `TextInput.tsx` |
| `groupbox-default` reported the fieldset's box as 168x60 against 132x24 | the reference's `StyledFieldset` sets no `box-sizing`, so it computes `content-box`; preflight's universal `border-box` reports the painted box instead | `box-content` on the fieldset | `GroupBox.tsx` |
| `.inset-surface`'s bevel was 4px short: its 2px borders painted inside `calc(100% - 4px)` instead of outside | `StyledScrollView:before` declares no `box-sizing` and computes `content-box`; the fork's base-layer `* { box-sizing: border-box }` rule — the one R95-20 moved into `@layer base` — made the pseudo-element `border-box` | `box-sizing: content-box` on `.inset-surface::before` | `components.css` |
| `textinput-placeholder`'s placeholder was a translucent grey, `oklab(0.1448 … / 0.5)` against `rgb(117, 117, 117)`, 485 differing pixels | preflight sets `::placeholder { color: color-mix(in oklab, currentcolor 50%, transparent) }`; the reference has no placeholder rule, so its fields show the UA colour | unlayered `.textinput-field::placeholder { color: revert }` | `components.css` |

The last two fixes are not TextInput-local decisions. `.inset-surface` is R95-4's shared class, and
its own comment defines it as the reference's `StyledScrollView` frame without the scroll region;
TextInput is its first consumer, so the class was wrong about itself and is fixed there, which also
means R95-14 (`Table`, `ScrollView`) and R95-11 (`Monitor`) inherit the corrected frame rather than
rediscovering it. The `revert` is unlayered for the same reason as R95-20's header-button rule: the
field's own utilities live in the `utilities` layer, and a layered rule would lose to them.

## 4. Deliberate differences

There are none in paint: after the four fixes every form case is at parity on all four surfaces,
and `test/visual/baselines/exceptions.json` stays empty (`cases: {}`). What differs is spelling —
which class or helper stands in for which reference declaration:

| Reference | Fork | Why |
| --- | --- | --- |
| `sharedWrapperStyles`, `min-height: blockSizes.md` | `flex items-center min-h-[36px]` | a literal, because Tailwind only scans classes that appear in source. 36px is `blockSizes.md`; 27px is the field's own minimum, and a 27px wrapper would change every case's geometry |
| `Wrapper = styled(StyledScrollView)` with a `$disabled` background | `createInsetSurface()` plus `bg-material` / `bg-canvas` | the shared class is exactly that frame; the background is a token utility |
| flat `Wrapper`'s `$disabled` branch | `createFlatBoxStyles()` plus `bg-flat-light` | the shared helper takes no disabled flag, so the class supplies it, as `Button` does |
| `StyledFieldset`'s two `borderDark` rings | one arbitrary `box-shadow` over `--t-border-dark` | Tailwind has no shadow utility for two offset rings; one property over the token says the same thing |
| the legend's `translateY` | `[transform:translateY(calc(-50%_-_2px))]` | a property, not a utility, for the same reason |
| the UA placeholder colour | `.textinput-field::placeholder { color: revert }` | rolls the author origin back to the UA value, so the match holds in every browser and theme instead of pinning Chromium's measured grey |
| styled-components' prop filtering | `multiline` is still spread onto the field | the reference spreads `...otherProps` and relies on the filter; the DOM is unchanged |
| `variant`, `fullWidth`, `disabled`, `shadow` as transient props | destructured, never forwarded | `$disabled` and friends never reached the DOM in the reference either |

## 5. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Fourth stage | `STAGES` is `frame`, `button`, `window`, `form`; a form case carries `component`, `subject`, `props` and optionally `label`/`content`, and both fixtures build the identical tree from that data | `layout.mjs` is untouched, so every committed Frame, Button and Window baseline still applies and each form cell takes a slot in the same 4x5 grid |
| Subject inside a wrapper | a TextInput's subject is the native `input`/`textarea`, not the component's wrapper div | the four surfaces read the element that paints, and the wrapper has no pixel of its own that the field does not cover; `data-subject` is forwarded to the field |
| Per-case owner | the thirteen form cases carry `owner: 'R95-15'`; everything else still falls back to `DEFAULT_OWNER = 'R95-6'` | a difference in a form case can no longer be recorded against the task that owned the comparison |
| No focus case | there is none for the form stage | a focused text field shows a blinking caret, which makes the pixel surface nondeterministic. Focus behaviour is covered by the specs |

No normalisation was added: the four findings above were fixed in the components rather than
tolerated in the probe, and the self-test is still **16** assertions (A1–A6, B1–B4, C1–C2,
D1–D4). The thirteen cases:

| Case | Subject | Tree / props |
| --- | --- | --- |
| `textinput-default` | the native `input` | `fullWidth`, `defaultValue: 'Aa 123'` |
| `textinput-auto` | the native `input` | `defaultValue` only, so the wrapper stays at content width |
| `textinput-flat` | the native `input` | `variant: 'flat'`, `fullWidth`, value |
| `textinput-multiline` | the native `textarea` | `multiline`, `rows: 3`, `fullWidth`, value |
| `textinput-placeholder` | the native `input` | `fullWidth`, `placeholder: 'Type here...'` |
| `textinput-disabled` | the native `input` | `fullWidth`, `disabled`, value |
| `textinput-disabled-flat` | the native `input` | `variant: 'flat'`, `fullWidth`, `disabled`, value |
| `textinput-disabled-multiline` | the native `textarea` | `multiline`, `rows: 2`, `fullWidth`, `disabled`, value |
| `textinput-no-shadow` | the native `input` | `shadow: false`, `fullWidth`, value |
| `groupbox-default` | the fieldset | label `Label here`, content `Some content here` |
| `groupbox-flat` | the fieldset | the same, `variant: 'flat'` |
| `groupbox-disabled` | the fieldset | label `Disabled`, `disabled`, content |
| `groupbox-no-label` | the fieldset | content only, no legend |

The stage added four reference images, `test/visual/baselines/reference/<theme>/form.png`, so the
committed set is **16** stage images (4 pixel themes x 4 stages), and one determinism session now
compares **208** cell images (52 cases x 4 pixel themes) instead of 156.

## 6. Verification

Run on this tree, in order; every command exited 0.

| Command | What it printed |
| --- | --- |
| `npm test` | 9 files, 98 tests passed |
| `npm run check:migration` | `Progress: 5/28 families migrated`; `Stories (reported separately): 28 files, 23 mention styled-components`; `Specs (reported separately): 39 files, 0`; `Compiler scope: in sync (31 src files covered)`; `Leakage check PASSED` |
| `npm run build` | `dist/index.mjs` 165.74 kB (gzip 28.07), `dist/index.cjs` 96.75 kB (gzip 21.70), `dist/index.css` 105.04 kB (gzip 28.18); 30 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 12 values, 19 types`, `Pending: 90 names (45 values, 45 types)`, self-test PASS |
| `npm run check:package` | PASS |
| `npm run check:consumer` | PASS, including `cjs rendered GroupBox and TextInput` and `esm rendered GroupBox and TextInput` |
| `npm run lint` | clean |
| `npm run typescript` | clean, no output; the program is the 31 `src` files `check:migration` reports as covered |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run check:visual` | `VISUAL: 52 cases, 4 stages, 59 themes (4 with pixels)`; 0 differing computed keys across 0 cases, 0 DOM paths, 0 a11y snapshots; `pixel-diff cases: 0 of 52`; `VISUAL: PASS` |
| `npm run check:visual:self-test` | `SELF-TEST: 16 PASS, 0 FAIL` |

The last two rows are the run recorded in `be2bd07`, which is also what `test/visual/.out/report.md`
holds at this commit: the gate takes about four minutes, so it was not re-run for this record.

The port moved the family out of the pending list: **32** implementation `.ts`/`.tsx` files still
import `styled-components` (34 before). One note on `check:migration`: it decides by substring, so
any occurrence of the word in a file counts. The comment this port added to `TextInput.tsx` spelled
it out and made the check fail on a file that has no import, so that sentence says "the styled
template layer" instead.

## 7. Open and follow-ups

- **The stories are local now.** `3f65a56` moved both onto `src` and the fork's own components;
  **23** story files still mention styled-components, which is what `check:migration` reports.
- **R95-26** owns the barrel. `GroupBox`, `TextInput` and their props types are root-exported; the
  other 23 families are not, and the `TextField` / `Fieldset` legacy aliases are its decision.
- **The corrected `.inset-surface` is shared.** R95-14 (`Table`, `ScrollView`) and R95-11
  (`Monitor`) will consume the same class, and its `content-box` pseudo-element is now part of what
  it promises. A later local override on one of those families would move the other two.
- **`multiline` is still spread onto the field**, exactly as the reference spreads
  `...otherProps`. React logs a dev-only unknown-attribute warning for it that styled-components'
  prop filtering used to hide; the DOM is unchanged, and the suite's stderr shows the warning
  without failing.
- **TextInput's `as` and `shadow` are contract, not spec lines.** The `GroupBox` suite drives its
  custom element and the harness measures `shadow: false`; the `TextInput` `as` path is typed and
  implemented but not asserted by its own suite.
