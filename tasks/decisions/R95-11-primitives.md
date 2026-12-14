# R95-11 Primitives — decision record

Date 2026-12-14. Task R95-11. The yardstick is the R95-8 harness, now at 130 cases (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip, 9 Slider,
9 TreeView, 11 Primitives) over 59 themes, of which 4 are captured as pixels. This record says
what was ported and the contract it keeps, how the reference's styles were re-spelled, the
three differences recorded as known ones, their public-API consequences, what changed in the
harness, what the run measures, and what stays open.

The branch `r95-11-primitives` was created on the `r95-5-storybook` tip `54e3871`; `origin/master`
lacks the Storybook 10 setup and `build-storybook` (recorded in board comment #1). Commits, in
order, on top of `54e3871`:

| Commit | Subject |
| --- | --- |
| `71a73bd` | feat(primitives): port Anchor, Separator, Handle, Avatar, Monitor and Hourglass to Tailwind |
| `639a29d` | docs(primitives): show the six with the fork's own components |
| `09e2159` | build(primitives): claim the six families in the build and API surface |
| `98a51cf` | test(primitives): port the six suites and cover the new semantics |
| `72538ca` | test(visual): compare the six primitives in a twelfth stage |

## 1. What was ported and the contract kept

All six families are Tailwind source in `src/<Family>/`, each with an `index.ts` barrel
re-exported from `src/index.ts`. The public names, props and `displayName`s are the
reference's; no new component name or prop was added beyond the accessibility defaults named
below.

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `Anchor` | `children`, `underline` (default `true`), plus `AnchorHTMLAttributes<HTMLAnchorElement>` and `CommonStyledProps` | forwarded to the `<a>` | `Anchor` |
| `Separator` | `size` (default `'100%'`), `orientation` (default `'horizontal'`), plus `HTMLAttributes<HTMLDivElement>` and `CommonStyledProps` | `forwardRef<HTMLDivElement>` to the root `div` | `Separator` |
| `Handle` | `size` (default `'100%'`), plus `HTMLAttributes<HTMLDivElement>` and `CommonStyledProps` | `forwardRef<HTMLDivElement>` to the root `div` | `Handle` |
| `Avatar` | `alt` (default `''`), `children`, `noBorder` (default `false`), `size` (default `35`), `square` (default `false`), `src`, plus `HTMLAttributes<HTMLDivElement>` and `CommonStyledProps` | `forwardRef<HTMLDivElement>` to the root `div` | `Avatar` |
| `Monitor` | `backgroundStyles`, `children`, plus `HTMLAttributes<HTMLDivElement>` and `CommonStyledProps` | `forwardRef<HTMLDivElement>` to the wrapper `div` | `Monitor` |
| `Hourglass` | `size` (default `30`), plus `HTMLAttributes<HTMLDivElement>` and `CommonStyledProps` | published as `forwardRef<HTMLSpanElement>`; the runtime element is the reference's `div` | `Hourglass` |

`AnchorProps`, `SeparatorProps`, `HandleProps`, `AvatarProps`, `MonitorProps` and
`HourglassProps` are exported from their component files and re-exported from the family
barrels.

- **Anchor stays a real `<a>`.** It keeps `underline` default `true`, paints the `visited:`
  colour and restores `box-content` so its computed box model matches the reference's
  content-box. The rendered element, forwarded ref and remaining anchor attributes are the
  reference's.
- **Separator exposes its orientation.** It renders `role="separator"` and
  `aria-orientation={orientation}` (set before the prop spread, so a consumer can override
  them). Props are widened to `React.HTMLAttributes<HTMLDivElement> & CommonStyledProps`
  (the Tooltip precedent), and `forwardRef<HTMLDivElement>` is added because the reference is
  a styled `div` that forwards refs.
- **Handle is hidden from assistive technology by default.** It sets `aria-hidden="true"` before
  the prop spread, so a consumer can override it; the reference sets none. Props widen with
  `React.HTMLAttributes<HTMLDivElement> & CommonStyledProps` and the ref forwards to the root
  `div`.
- **Avatar keeps `alt` on the `<img>`.** `alt` defaults to `''`; `children` render only as the
  no-`src` fallback. The circle is `rounded-[50%]`, not `rounded-full` (which computes to
  9999px), and `noBorder` drops both the border and the background.
- **Monitor uses the shared inset surface.** Its background is
  `createInsetSurface({ shadow: false })` plus `w-full h-full`, the wrapper carries
  `box-content`, and the body and stand combine utilities with the `.monitor-body` /
  `.monitor-stand` pseudo rules in `@layer components`. The pseudo-elements that paint borders
  set `box-sizing: content-box` (the inset-surface precedent).
- **Hourglass keeps its published ref type.** `forwardRef<HTMLSpanElement>` remains the
  published type while the runtime element is the reference's `div` (source-compatible; the
  type was already wrong in the reference). The animated GIF is the normal background, and
  `@media (prefers-reduced-motion: reduce)` swaps to the GIF's first frame as a 60x60 PNG
  (`src/Hourglass/base64hourglassStill.tsx`, 889 bytes) via two inline custom properties on
  `span.hourglass-image`; no extra DOM node is added.

The six inherited suites were rewritten as Vitest suites (`98a51cf`) with plain `render` and
**53** tests — Anchor 10, Separator 9, Handle 9, Avatar 11, Monitor 7, Hourglass 7 — covering
the new semantics above as well as the reference's contract. The six paths moved from
`pendingSuites` to `portedSuites` in `test/suites.ts`, and `src` for all six was removed from
the `tsconfig.json` excludes. The stories (`639a29d`) import the fork's own components and
inline styles over `var(--t-*)` instead of the published package, styled-components and
`@storybook/react`; titles, story names, copy and markup are unchanged. The build commit
(`09e2159`) moved the six families from pending to supported in
`scripts/component-status.json` and `scripts/api-surface.json` and extended
`scripts/check-consumer.mjs` with SSR renders of all six on both `cjs` and `esm`.

## 2. Implementation map

| Reference declaration | Fork spelling | Why |
| --- | --- | --- |
| `StyledAnchor`: `color: theme.anchor`, `font-size: inherit`, underlined unless `underline={false}`, `:visited` in `theme.anchorVisited`, content-box | `<a>` with `box-content text-anchor text-[length:inherit] visited:text-anchor-visited` and `underline` / `no-underline` | `box-content` restores the reference's computed content-box against preflight's `border-box`; `visited:` keeps the visited colour |
| `StyledSeparator`: orientation border pairs, no `box-sizing`, no role | `box-content` plus horizontal `border-t-2 border-b-2 border-t-border-dark border-b-border-lightest` or vertical `border-l-2 border-r-2 border-l-border-dark border-r-border-lightest`; `role="separator"` and `aria-orientation={orientation}`; `width`/`height` inline from `getSize(size)` | one utility per reference declaration; the role and orientation are the accessibility addition; `style` and `...otherProps` spread last |
| `StyledHandle`: `display: inline-block`, `box-sizing: border-box`, `width: 5px`, `height: getSize(size)`, `borderLightest` top/left, `borderDark` bottom/right, `background: material` | `inline-block box-border w-[5px] bg-material` plus the four 2px border sides and their colours; `height` inline from `getSize(size)`; `aria-hidden="true"` before the spread | exact geometry and bevel; the aria default is the accessibility addition |
| `StyledAvatar`: `inline-block`, `box-sizing: border-box`, `object-fit: contain`, `overflow: hidden`, size square, 50% radius (0 for `square`), bevel border and `material` background unless `noBorder`, flex-centred bold `1rem` fallback without `src` | `box-border inline-block object-contain overflow-hidden`, `rounded-[0]` / `rounded-[50%]`, bevel utilities and `bg-material` unless `noBorder`, `!src && 'flex items-center justify-around font-bold text-[1rem]'`; `<img>` `block object-contain w-full h-full`; width/height inline | `rounded-[50%]` matches the reference's 50% radius rather than `rounded-full`'s 9999px; image and fallback are mutually exclusive |
| `StyledMonitor` wrapper and inner: `position: relative`, `display: inline-block`, content-box, `padding-bottom: 26px`; body 195x155 with 12px padding, 4px bevel, dotted outline, box-shadow; stand geometry and inset shadow | wrapper `relative inline-block box-content pb-[26px]`, inner `relative box-content`; body utilities `relative z-[1] box-border w-[195px] h-[155px] p-[12px] bg-material` with 4px bevel, outline and `[box-shadow:...]`; stand utilities with arbitrary transform and `[box-shadow:...]`; background `createInsetSurface({ shadow: false })` plus `w-full h-full` | utilities reproduce the reference's declarations; the shared inset surface paints the background; identity classes `monitor-body` and `monitor-stand` are the hooks for the pseudo-element rules |
| Monitor body `::before` dotted ring and `::after` green indicator; stand `::before`/`::after` platforms | `.monitor-body::before`, `.monitor-body::after`, `.monitor-stand::before`, `.monitor-stand::after` in `@layer components` in `src/TailwindTheme/components.css`, each setting `box-sizing: content-box` and `border: 0 none` where unpainted sides must stay `none` | pseudo-elements cannot be utilities; `box-sizing: content-box` restores the reference's computed box model against preflight, the inset-surface precedent |
| `StyledHourglass` outer size square and inner image span | outer `inline-block box-content` with inline `width`/`height` from `getSize(size)`; inner `span.hourglass-image box-content block h-full w-full` with inline `--hourglass-animated` and `--hourglass-still`; `.hourglass-image` and its `@media (prefers-reduced-motion: reduce)` rule in `@layer components` | the GIF is the normal background; reduced motion swaps to the still frame through two custom properties, with no extra DOM node |
| `Hourglass` reference renders a styled `div`; no still frame | runtime element stays the reference's `div`; `forwardRef<HTMLSpanElement>` type kept; `base64hourglassStill.tsx` adds the 60x60 PNG first frame | the published type is preserved for source compatibility; the type was already inaccurate in the reference |

## 3. Deliberate differences

The twelfth stage has eleven cases. Eight are at parity on every surface:
`anchor-default`, `anchor-plain`, `avatar-image`, `avatar-children`, `avatar-square`,
`monitor-default`, `monitor-children` and `hourglass-default`. Three record differences, all
`owner: 'R95-11'`, `computed: []`, `maxDiffRatio: 0`, so the stage passes with **0 unexpected**
differences and **43** cases are recorded in total (R95-11: 3, R95-13: 9, R95-16: 3, R95-17: 6,
R95-18: 2, R95-21: 6, R95-22: 5, R95-24: 9):

| Case | Subject | Recorded paths | Surfaces |
| --- | --- | --- | --- |
| `separator-horizontal`, `separator-vertical` | the root `div` | `root.attrs.role` and `root.attrs.aria-orientation` (2 paths each) | DOM and accessibility (`a11y: true`) |
| `handle-default` | the root `div` | `root.attrs.aria-hidden` (1 path) | DOM only |

**Why the DOM paths differ.** The fork's `Separator` carries `role="separator"` and
`aria-orientation="horizontal"` / `"vertical"` so the separator is identifiable to assistive
technology, while `react95@4.0.0`'s `div` has neither attribute. The fork's `Handle` carries
`aria-hidden="true"` because it is a purely decorative drag affordance, while the reference's
handle has no `aria-hidden`.

**Why the accessibility snapshot differs for the separators.** The role reaches Chromium's
accessibility tree, so both separator cases have `a11y: true`. `handle-default` does not
(`a11y: false`): the hidden handle is not exposed either way.

**Nothing paints differently anywhere in the stage.** Every primitives case records
`maxDiffRatio: 0` — 0 differing pixels on all four pixel themes — and `computed: []` — 0
differing computed keys across all 59 themes. The recorded differences are this task's
deliberate accessibility additions.

## 4. Public-API consequences

- **Separator's and Monitor's props types are widened** to
  `React.HTMLAttributes<HTMLDivElement> & CommonStyledProps`, following the Tooltip precedent,
  so all HTML attributes and `CommonStyledProps` are typed. Both forward refs as the
  reference's styled `div` did. This is additive: the reference's props remain valid.
- **Handle's default `aria-hidden` is new DOM output.** A consumer can override it through the
  prop spread; the reference emits no `aria-hidden`.
- **Hourglass's ref type stays `HTMLSpanElement`** while the runtime element is the
  reference's `div`, and the source casts the ref to the div's ref type. The public type is
  unchanged from the reference (and was already wrong there), so no consumer source breaks.
- **The `as` decision is not made here** and stays with R95-26, along with the legacy aliases
  `Bar`→`Handle`, `Divider`→`Separator` and `Desktop`→`Monitor`.

## 5. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Twelfth stage | `STAGES` appends `primitives`; `casesFor('primitives')` selects the eleven new cases | `layout.mjs` is untouched, so the stage is another 4x5 grid in the same twelve-stage layout; every committed baseline for the eleven earlier stages still applies |
| `primitivesCase` shape | a case carries `component`, `props`, optional `children` and `owner: 'R95-11'` | the shape is data, not a second renderer: both fixtures consume the same fields and render the same data |
| Subject marked through the spread props | both fixtures render the same component with the same data and mark the subject through the spread props | a case cannot describe different trees to each side; the only per-side difference is which library the component comes from |
| Frozen animated images | `capture.mjs` launches Chromium with `--blink-settings=imageAnimationPolicy=2` on both sides, freezing animated images to their first frame | a probe showed the reference Hourglass GIF keeps animating under `prefers-reduced-motion` (1451 of 3600 pixels changed over 700 ms), so it is not a deterministic pixel oracle; with the flag the reference's frozen first frame and the fork's still PNG are identical (0 differing pixels measured). This is a capture normalisation applied to both sides, not a widened gate: CSS transitions/animations were already disabled, computed/DOM/a11y exceptions are unchanged, and A7/A8 still prove the pixel bounds |
| Self-test | only the A3 comment changed to twelve stages | self-test logic is unchanged and still reports 18 assertions |

`exceptions.json` gained the three R95-11 entries (`separator-horizontal`, `separator-vertical`
and `handle-default`) with `computed: []`, `maxDiffRatio: 0`, their DOM paths and the
separator `a11y: true`. `--record` wrote four new reference images,
`test/visual/baselines/reference/<theme>/primitives.png` (original, blackAndWhite, blue,
candy), so the committed set is **48** stage images (4 pixel themes x 12 stages) and one
determinism session compares **520** cell images (130 cases x 4 pixel themes) instead of 476.
`test/visual/README.md` was updated with the twelfth stage's counts, its exception rows, the
twelve-stage layout and the image-freeze note.

The eleven cases:

| Case | Component | Props and children |
| --- | --- | --- |
| `anchor-default` | `Anchor` | `href: 'https://example.com'`, `target: '_blank'`, children `Everybody likes this` |
| `anchor-plain` | `Anchor` | same, `underline: false` |
| `separator-horizontal` | `Separator` | default props |
| `separator-vertical` | `Separator` | `orientation: 'vertical'`, `size: 43` |
| `handle-default` | `Handle` | `size: 35` |
| `avatar-image` | `Avatar` | inline SVG `src`, `alt: 'Avatar'`, `size: 50` |
| `avatar-children` | `Avatar` | `size: 50`, children `AK` |
| `avatar-square` | `Avatar` | `size: 50`, `square: true`, `noBorder: true`, children `AK` |
| `monitor-default` | `Monitor` | `backgroundStyles: { background: 'blue' }` |
| `monitor-children` | `Monitor` | same, children `Hi!` |
| `hourglass-default` | `Hourglass` | `size: 32` |

## 6. Verification

Every command below exited 0 on the branch head `72538ca` on this tree before this record's
commit. The figures were measured on that tree; this record and the overview it updates add to
the measured diff but change no source.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean, exit 0 (`oxlint src`) |
| `npm run typescript` | clean, exit 0; 72 `src` files in the program |
| `npm test` | 27 files, 473 tests (53 new: Anchor 10, Separator 9, Handle 9, Avatar 11, Monitor 7, Hourglass 7; TreeView 28 and the other suites unchanged) |
| `npm run build` | `dist/index.mjs` 262.72 kB (gzip 57.84), `dist/index.cjs` 163.85 kB (gzip 46.44), `dist/index.css` 122.72 kB (gzip 31.22); 71 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 30 values, 39 types`, `Pending: 52 names (27 values, 25 types)`, self-test PASS |
| `npm run check:package` | PASS, `Consumer types: OK` |
| `npm run check:consumer` | PASS for `cjs` and `esm`, including `PASS cjs/esm rendered Anchor`, `Separator`, `Handle`, `Avatar`, `Monitor`, `Hourglass` |
| `npm run check:migration` | `Progress: 19/28 families migrated`; `Stories (reported separately): 29 files, 8 mention styled-components`; `Specs (reported separately): 39 files, 0 mention styled-components`; `Compiler scope: in sync (72 src files covered)`; `Leakage check PASSED` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run build-storybook` | `Storybook build completed successfully`; `index.json` has 9 stories (3 existing + `typography-anchor--default`, `layout-separator--default`, `controls-handle--default`, `other-avatar--default`, `other-monitor--default`, `other-hourglass--default`) |
| `npm run check:visual` | 130 cases, 12 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19; 0 differing computed keys across 0 cases, 178 DOM paths across 40 cases, 13 accessibility cases, 2 of 130 pixel cases; `unexpected: 0`; `resolved: 0`; `known differences: 43 cases recorded (R95-11: 3, R95-13: 9, R95-16: 3, R95-17: 6, R95-18: 2, R95-21: 6, R95-22: 5, R95-24: 9)`; within floor 0; PASS |
| `npm run check:visual:self-test` | 18 PASS / 0 FAIL; A3 520 reference cell PNGs worst 14 px (`candy/primitives/anchor-default`), A4 520 fork cells worst 14 px, A5 48 stage PNGs worst 14 px, A6 48 committed images worst 0.00% |

The visual row was read from `test/visual/.out/report.md`; this record does not re-run the
browser check. The counts it prints are the ones quoted above.

The port moved six families out of the pending list: **15** implementation `.ts`/`.tsx` files
still import `styled-components` (21 before — this port's six components were the ones that
changed). `check:migration` decides by substring, so any occurrence of styled-components
counts; this port's components, specs and stories mention styled-components zero times.

The measured task diff before this record was **44 files, +1072/−478**
(`git diff --stat 54e3871..72538ca`): the six components, barrels and root exports, the six
suites and stories, the Hourglass still frame, the Monitor and Hourglass rules in
`components.css`, the manifest and consumer fixture, the `component-status`/`tsconfig` entries,
`.storybook/main.ts`, `test/suites.ts`, and the twelfth stage with its README, exception
entries, harness changes and four reference images. This record and the overview it updates
add to that number.

## 7. Open and follow-ups

- **`Button.unported.stories.tsx` stays parked.** Flat still needs `Toolbar` (R95-12) and
  `ScrollView` (R95-14); Thin needs those plus `Separator`. Nothing could be restored by
  `Separator` alone.
- **Handle's story drops the `AppBar`/`Toolbar` (R95-12) stand-in** and uses a plain
  `inline-flex` wrapper over `var(--t-material)`.
- **The animated (non-reduced-motion) Hourglass path is not pixel-compared.** The harness
  always reduces motion, and the still frame is compared against the frozen reference.
- **R95-26 owns the legacy aliases** `Bar`→`Handle`, `Divider`→`Separator`, `Desktop`→`Monitor`
  and any `as` decision.
- **The branch is committed, not pushed.** It sits on `r95-5-storybook` and needs the lead's
  rebase.
