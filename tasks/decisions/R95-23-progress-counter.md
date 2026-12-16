# R95-23 ProgressBar and Counter — decision record

Date 2026-12-16. Task R95-23. The yardstick is the R95-8 harness, now at 179 cases (17 stages:
14 Frame, 18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip, 9 Slider,
9 TreeView, 11 Primitives, 9 Toolbar and AppBar, 9 Table and ScrollView, 14 Inputs, 4 DatePicker
and 13 Display) over 59 themes, of which 4 are captured as pixels. This record says what was ported
and the contract it keeps, the indeterminate/min-max decision and escalation, the Counter
accessibility contract, the implementation map, the API closure, what the seventeenth stage found,
what the harness change does, the verification, and what stays open.

Commits, in order:

| Commit | Subject |
| --- | --- |
| `3de5427` | feat(progressbar): port ProgressBar to Tailwind |
| `f35663f` | feat(counter): port Counter and Digit to Tailwind |
| `408def1` | build(api): claim Counter and ProgressBar and expose Progress |
| `cca4242` | docs(counter,progressbar): show Counter and ProgressBar with the fork's own components |
| `dda1016` | test(counter,progressbar): port the Counter and ProgressBar suites |
| `9bd2d2e` | fix(display): match the reference's content-box roots and ProgressBar tree |
| `882c83f` | test(visual): compare Counter and ProgressBar in a seventeenth stage |

The record commit follows.

## 1. What was ported and the contract kept

Both families are rewritten as Tailwind source with no styled-components: `ProgressBar` in
`src/ProgressBar/ProgressBar.tsx` with `src/ProgressBar/index.ts`, and `Counter` in
`src/Counter/Counter.tsx` with an internal `Digit` in `src/Counter/Digit.tsx`. The public surface is
the reference's, not a redesign:

| Name | Props | Default |
| --- | --- | --- |
| `ProgressBar` | `hideValue?: boolean`, `shadow?: boolean`, `value?: number`, `variant?: 'default' \| 'tile'`, plus `React.HTMLAttributes<HTMLDivElement>` and `CommonStyledProps` | `shadow = true`, `variant = 'default'`, `hideValue = false`, `value` omitted |
| `ProgressBarProps` | the same fields | — |
| `Counter` | `minLength?: number`, `size?: Sizes \| 'xl'` (`'sm' \| 'md' \| 'lg' \| 'xl'`), `value?: number`, plus `React.HTMLAttributes<HTMLDivElement>` and `CommonStyledProps` | `minLength = 3`, `size = 'md'`, `value = 0` |
| `CounterProps` | the same fields | — |

- **ProgressBar uses the shared inset surface.** The cutout is
  `createInsetSurface({ shadow })` — the shared `inset-surface` / `inset-surface-shadow` from
  R95-4/R95-15, not a local reproduction. The cutout directly holds the bars for the default
  variant or the tile row for the tile variant, matching the reference's `default`/`tile` DOM.
- **Tiles are measured, as in the reference.** A `useRef` on the tile wrapper measures its width,
  computes `Math.round(((value / 100) * width) / 17)` tiles of 17px, and recomputes on a `window`
  `resize` listener; the effect removes the listener on cleanup. The value prop omitted leaves the
  tile count empty.
- **The clip-path transition is the only motion.** The filled bar transitions clip-path for
  `0.4s linear`; `motion-reduce:transition-none` disables it under `prefers-reduced-motion`.
- **Root semantics.** The root is `role="progressbar"` with `aria-valuemin={0}`,
  `aria-valuemax={100}` and `aria-valuenow` set to `Math.round(clampedValue)` only for finite
  `value` props, where `clampedValue` clamps that number to 0–100; the visible value text shows
  the same clamped percentage. Non-finite values (`NaN`, `Infinity`, `-Infinity`) are treated like
  an omitted value — no `aria-valuenow` and no value text (`displayValue` is `null`), the
  indeterminate state of section 2, with a 0% clip-path and no tiles. The painted fill is unchanged
  for finite out-of-range values: the clip-path uses the clamped percentage (150 and 100 paint the
  same, -5 and 0 paint the same).
- **Why `Progress` comes from the ProgressBar barrel.** `Progress` and `ProgressProps` are
  deprecated aliases of `ProgressBar` and `ProgressBarProps`, declared in
  `src/ProgressBar/index.ts` (not a file under `src/legacy`). `src/legacy/Progress.tsx` was deleted
  in `408def1`; keeping the alias beside its target keeps the pair in one barrel and avoids a
  one-line legacy shim importing its own replacement.

## 2. The indeterminate/min-max decision and escalation

Escalation R95-23#1 (2026-12-16) recorded that `react95@4.0.0` has no min/max props, no
indeterminate variant and no keyframes for the progress bar. The chosen answer is option A: keep
the reference API (no `min`/`max` props and no `indeterminate` prop or variant), expose the
fixed 0–100 range through `aria-valuemin`/`aria-valuemax`, omit `aria-valuenow` and the value text
when `value` is omitted, and add no animation for the indeterminate state — only the existing
clip-path transition, disabled under `prefers-reduced-motion`. There is no new prop and no new
keyframe; the indeterminate case is the reference's `value`-less render with its accidental
`undefined%undefined%` text replaced by omitted text (section 6).

A peer comparison of the current progress APIs supports the same reading.
`@ui-sdk/core@0.1.0-beta.25` (installed): `min`/`max` optional, defaults 0/100, silently clamped; an
omitted or `null` value is indeterminate; `aria-valuemin`/`aria-valuemax` always emitted
(`node_modules/@ui-sdk/core/dist/foundation/gauge/gauge.d.ts:18-50`, `gauge.js:6-24,56-61`,
`dist/components/progress/progress.js:20-44`). Base UI 1.9.0 (source at tag v1.9.0): `min`/`max` with
the same 0/100 defaults and silent clamp, `value: number | null` required, `null` = indeterminate,
always emits the ARIA range (https://raw.githubusercontent.com/mui/base-ui/v1.9.0/packages/react/src/progress/root/ProgressRoot.tsx).
Radix `@radix-ui/react-progress@1.2.4`: `max` only, `min` hard-coded 0, invalid `value` falls back to
`null` (indeterminate) with `console.error`, `value={null}` or omitted = indeterminate
(https://raw.githubusercontent.com/radix-ui/primitives/main/packages/react/progress/src/progress.tsx).
shadcn/ui registry `progress.tsx` forwards Radix props, but its indicator hard-codes `100` in
`translateX`, so `max` changes only the ARIA range, not the fill
(https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/progress.tsx).
Conclusion: the fixed 0–100 range with an always-emitted ARIA range stays; a `min`/`max` API is an
additive enhancement to escalate separately if ever needed, not part of this port.

## 3. The Counter accessibility contract

- The wrapper is `role="img"`. It carries a default `aria-label={String(value)}` unless the caller
  passes `aria-label` or `aria-labelledby`; `aria-labelledby` is forwarded unchanged.
- Each `Digit` wrapper is `aria-hidden="true"`, so a screen reader gets one accessible value
  (`value`, not the zero-padded display string) rather than seven segments per digit.
- The visual digits are `value.toString().padStart(minLength, '0').split('')`, so `minLength`
  pads with leading zeros visually while the `aria-label` remains `String(value)`.
- Geometry: `Digit` is internal (not root-exported); each digit is a `.digit-wrapper` span set in
  one `.digit-*` block in `src/TailwindTheme/components.css`, driven by `--digit-pixel`
  (sm 1, md 2, lg 3, xl 4 px). Active segments use `--react95-digit-primary-color` (`#ff0102`);
  inactive segments use the shared `.bg-hatched` texture via `createHatchedBackground()`, with
  `--w95-hatch-color` set to the digit background colour (`#000000`) and `--w95-hatch-background`
  to the secondary colour (`#740201`) — the reference's main/secondary order.

## 4. Implementation map

| Part | What it paints | Where |
| --- | --- | --- |
| ProgressBar root | `role="progressbar"`, range aria, `h-[36px] w-full inline-block box-content` | `ProgressBar.tsx` |
| Cutout | `createInsetSurface({ shadow })` plus `h-full w-full relative text-center p-0 overflow-hidden before:z-[1]` | `ProgressBar.tsx` |
| Default variant | Backing div `bg-canvas text-material-text` (`w-[calc(100%-4px)] h-[calc(100%-4px)]`) with the value text, plus an absolutely positioned `bg-progress` fill div clipped by `polygon(0 0, value% 0, value% 100%, 0 100%)`; 0.4s clip-path transition, none under reduced motion | `ProgressBar.tsx` |
| Tile variant | `ref={tilesWrapperRef}` row (`w-[calc(100%-6px)] h-[calc(100%-8px)] inline-flex`) of 17px `bg-progress` spans bordered by `border-material`; count recomputed on value change and window resize | `ProgressBar.tsx` |
| Counter wrapper | `createBorderStyles({ style: 'status' })` + `inline-flex bg-black box-content`, `role="img"`, default `aria-label` | `Counter.tsx` |
| Digits | One internal `Digit` per character, `aria-hidden="true"`, `.digit-wrapper` with `--digit-pixel` and the three `--react95-digit-*` colours | `Digit.tsx` |
| Digit geometry | The single `.digit-*` block (`11 x 21` pixels, segments and pseudo-elements, active/inactive states) | `src/TailwindTheme/components.css` |
| Inset surface | `.inset-surface` and `.inset-surface-shadow` (bevel `content-box`), shared since R95-15 | `src/TailwindTheme/components.css` |

## 5. API closure

`408def1` closed the surface: `src/index.ts` exports both families, `src/ProgressBar/index.ts`
exports `Progress` and `ProgressProps` as deprecated aliases, `src/legacy/Progress.tsx` is
deleted, leaving **11** legacy shim files plus the `index.ts` barrel (11 root-reachable alias
values: `Bar`, `Cutout`, `Desktop`, `Divider`, `Fieldset`, `List`, `ListItem`, `NumberField`,
`Panel`, `TextField`, `Tree`), `tsconfig.json` has no `Progress`/`Counter`/`ProgressBar` excludes,
`scripts/component-status.json` has empty `pending`, `scripts/api-surface.json` has empty
`pending`, `scripts/check-migration.mjs` has an empty `BLOCKED_LEGACY`, and
`scripts/check-consumer.mjs` renders both families and asserts `Progress === ProgressBar` in ESM
and CJS. `npm run check:api` reports `Supported: 58 values, 65 types`, `Additions: 17 names
(4 values, 13 types)`, `Replacements: 4 absent` and `Pending: 0 names (0 values, 0 types)`;
`npm run check:migration` reports `Progress: 28/28 families migrated` with
`Stories (reported separately): 29 files, 0 mention styled-components` and
`Specs (reported separately): 40 files, 0 mention styled-components`, `Compiler scope: in sync
(108 src files covered)` and `Leakage check PASSED.`

## 6. What the seventeenth stage found

`882c83f` adds the `display` stage with **13 cases** in `test/visual/cases.mjs`, all `owner:
'R95-23'`, subject each component root: 7 ProgressBar cases (`progress-bar-default` value 40,
`progress-bar-zero`, `progress-bar-full` value 100, `progress-bar-tile` variant tile value 60,
`progress-bar-hide-value` hideValue value 40, `progress-bar-no-shadow` shadow false value 40,
`progress-bar-indeterminate` no value) and 6 Counter cases (`counter-default` value 13,
`counter-small` size sm value 7, `counter-large` size lg value 42, `counter-xl` size xl value 8,
`counter-padded` value 32/minLength 4, `counter-zero`). It adds four reference images
(`display.png` for `original`, `blackAndWhite`, `blue`, `candy`) for **68** total (4 themes x 17
stages). The stage found two real port bugs, both fixed in `9bd2d2e`:

- **Content-box roots.** The reference roots declare no `box-sizing` and compute `content-box`,
  while preflight made the fork `border-box` (widening the counter by its 4px border). Both roots
  now carry `box-content`.
- **ProgressBar tree.** The reference's cutout is `styled(StyledScrollView)` — only the outer inset
  div — so the fork's extra inner content div was wrong; the bars/tiles now sit directly in the
  cutout.

The remaining difference is deliberate: the indeterminate case omits the value text where the
reference renders `undefined%undefined%`, recorded as `computed: ["text"]`, `maxDiffRatio: 0.012`
(1.2%). The other 12 cases record only the aria range on the progressbar root (DOM only, 2 paths
each) or the Counter's single accessible value and `aria-hidden` digits (5 paths, 6 for
`counter-padded`, DOM + a11y). `exceptions.json` holds **81** recorded cases, 13 of them R95-23.
The two normal runs produced identical summaries (`VISUAL: 179 cases, 17 stages, 59 themes (4 with
pixels)`, 1 computed key across 1 case, 394 DOM paths across 77 cases, 42 a11y cases, 6 of 179
pixel cases, unexpected 0, within floor 0, PASS), which is the stage's determinism proof.

## 7. Harness change and why the gate is no weaker

The stage adds four reference images and records the 13 cases in
`test/visual/baselines/exceptions.json`; it introduces no new freeze or suppression mechanism. The
only motion in either family is the ProgressBar clip-path transition, which the existing harness
`animation/transition: none !important` and `reducedMotion: 'reduce'` already freeze, so the
captured state is deterministic without a new hook. The two consecutive normal runs produced
identical summary lines, and the self-test stayed at 18 PASS / 0 FAIL.

## 8. Verification

Run on the final tree `882c83f` (branch `r95-23-progress-counter`, from master `ac3dddf`), in
order; every command exited 0. This record and the overview and inventory it updates change no
source.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean (0) |
| `npm run typescript` | clean (0); 108 `src` files |
| `npm test` | 41 files, 651 tests |
| `npm run build` | `dist/index.mjs` 221.01 kB (gzip 56.57), `dist/index.cjs` 180.13 kB (gzip 51.52), `dist/index.css` 129.74 kB (gzip 32.24); 107 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 58 values, 65 types`, `Additions: 17 names (4 values, 13 types)`, `Replacements: 4 absent`, `Pending: 0 names (0 values, 0 types)`, PASS and self-test |
| `npm run check:package` | PASS, `Consumer types: OK` |
| `npm run check:consumer` | 57 PASS lines including both render blocks and the alias check, smoke PASSED |
| `npm run check:migration` | `Progress: 28/28 families migrated`; `Stories (reported separately): 29 files, 0 mention styled-components`; `Specs (reported separately): 40 files, 0 mention styled-components`; `Compiler scope: in sync (108 src files covered)`; `Leakage check PASSED.` |
| `npm run check:themes` | 60 themes up to date |
| `npm run check:theme` | 19 assertions |
| `npm run check:visual` (twice) | both `VISUAL: 179 cases, 17 stages, 59 themes (4 with pixels)`; computed 1 key across 1 case; DOM 394 paths across 77 cases; a11y 42 cases; pixels 6 of 179; known differences 81 (R95-11: 3, R95-12: 4, R95-13: 9, R95-14: 3, R95-16: 3, R95-17: 6, R95-18: 2, R95-19: 14, R95-21: 6, R95-22: 5, R95-23: 13, R95-24: 9, R95-25: 4); unexpected 0; within floor 0; PASS |
| `npm run check:visual:self-test` | 18 PASS |
| `npm run build-storybook` | success; 48 story entries, including `controls-progressbar--default`, `controls-progressbar--tile`, `controls-progressbar--hide-value` and `other-counter--default` |

## 9. Open and follow-ups

- **No min/max props.** The ProgressBar range is fixed at 0–100, per escalation R95-23#1 option A;
  a `min`/`max` API would be a new addition, not a port.
- **No indeterminate animation.** The indeterminate state renders a static empty bar; no keyframes
  were added. The only motion is the clip-path transition.
- **No runtime deprecation warning.** `Progress`/`ProgressProps` are marked `@deprecated` in types
  and JSDoc only; there is no `console.warn` at runtime.
- **Out-of-range and non-finite inputs.** Because the root always declares `aria-valuemin="0"` and
  `aria-valuemax="100"`, out-of-range and non-finite inputs are now clamped/indeterminate for the
  exposed value and text while painting is unchanged: finite values clamp to 0–100 for
  `aria-valuenow` and the visible text, and 150/-5 paint the same as 100/0 via the clamped
  clip-path; `NaN`/`Infinity` render as the absent (indeterminate) state. No `min`/`max` props were
  added.
- **Nothing is pushed.** The branch `r95-23-progress-counter` is local; rebasing onto `master` is
  the lead's decision.
