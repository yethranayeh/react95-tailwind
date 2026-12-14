# R95-8 Visual and accessibility comparison — decision record

Date 2026-12-13. Task R95-8. This record fixes how the fork is compared, for visual and
accessibility parity, against the published `react95@4.0.0`: which artifacts are pinned, how the
two sides are isolated, what is captured, by which probe, and which differences are tolerated.
It was written as a design record before the harness existed; it now describes the harness as
implemented in `test/visual/`. The commands, the layout and the install steps are in
`test/visual/README.md`; section 11 records what the first full comparison found.

## 1. Shape of the comparison

The reference is the oracle. The fork is measured against it, not the other way round, and no fork
regression is baked into a reference image. Four surfaces are captured and reported separately, so
that a difference in one does not read as a failure of another.

| # | Surface         | Coverage                                            | What a failure means                                             |
| - | --------------- | --------------------------------------------------- | ---------------------------------------------------------------- |
| 1 | Computed styles | every comparison theme                              | A style property differs from the reference for that case        |
| 2 | Pixels          | themes `original`, `blackAndWhite`, `blue`, `candy` | Something is painted that the computed-style probe does not name |
| 3 | DOM             | normalised semantic tree                            | Structure or attributes differ from the reference                |
| 4 | Accessibility   | Playwright aria snapshot                            | The accessible tree or role differs from the reference           |

Both sides receive identical props, the same fonts, the same theme and the same state. The
reference side is the 4.0.0 tarball exactly as published; nothing is patched on it.

Probes are read unfocused, by design: focus is a state change, so it belongs to the pixel
surface. There it is exercised per side, because focus is per document — each iframe is focused,
asserted to match `:focus-visible`, measured and screenshotted while it still has focus, then
blurred. A focus ring that never matched cannot read as a pixel difference with no cause.

## 2. Pinned artifacts

| Item                       | Value                                                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Reference package          | `react95`, exact `4.0.0` (published 2022-11-13)                                                                      |
| Tarball                    | `https://registry.npmjs.org/react95/-/react95-4.0.0.tgz`                                                             |
| Integrity                  | `sha512-C/2Ecws+ShHMJa3/ki6d3ufCukEYyZ+up45NJhX+uecFh5sXNdkEX8bPZ4pKTGl0mSTMkiCJTGOJB1Gmf1W3dA==`                    |
| Downloaded tarball SHA-256 | `100e0ca3989c24bc41fae1d10098777173cb1f87cc4b6bef9a9326f3223336b5`                                                   |
| Reference module formats   | CJS `dist/*.js` and ESM `dist/*.mjs`; the theme map `dist/themes` is CJS only                                        |
| Reference CSS              | no CSS file; styled-components injects CSS at runtime                                                                |
| Reference themes           | 59 in `dist/themes`                                                                                                  |
| styled-components          | `5.3.11` (the reference peer range is `>= 5.3.3`)                                                                    |
| Reference runtime          | React and React DOM `18.3.1`                                                                                         |
| Fork runtime               | React and React DOM `19.3.1` (the repository's own)                                                                  |
| Fork build                 | Vite `5.4.21`, `@tailwindcss/vite` and `tailwindcss` `4.3.0`, CSS through the fork's own `src/index.ts` pipeline     |
| Browser driver             | Playwright `1.66.0`                                                                                                  |
| Chromium                   | `160.0.8195.19`, revision 1259                                                                                       |
| CI image                   | `mcr.microsoft.com/playwright:v1.66.0-noble@sha256:34fd38488e4367bb217f88795119f8f07eb2822ee8684d7f24d3430945319bbe` |

**Why the reference gets its own React.** The reference runtime is React and React DOM `18.3.1`,
installed in an isolated fixture package, `test/visual/reference/package.json`, so that the
library's React 19 stays untouched. `react95@4.0.0`'s styled-components v5 stack predates React 19,
so it is not rendered in the fork's tree at all: the reference document gets its own React realm
inside an iframe. The two runtimes never share a module registry, a hook dispatcher or a scheduler.

## 3. Isolation model

One harness page holds two same-origin iframes. Each iframe is a separate HTML document: one loads
the reference bundle, the other the fork bundle. Each document is 800x600 CSS pixels at device
scale factor 1.

Isolation is the point of this arrangement, not a convenience:

- each document has its own `:root`, so the fork's `[data-theme=...]` selectors cannot reach the
  reference document;
- the fork's `*{box-sizing:border-box}` reset cannot reach the reference document;
- styled-components' injected `<style>` tags cannot reach the fork.

Two separate Playwright pages would not prove any of this. Two iframes in one page do: the reference
and the fork are resolved against the same browser process, the same device scale and the same
viewport, while remaining separate documents. A leak between them is exactly what the duplicate
`:root` would expose.

Both sides apply their own `styleReset` string and wire the same MS Sans Serif font files. The
reference follows its README recipe, an `@font-face` built from `react95/dist/fonts/*.woff2`; the
fork receives the same family from `src/global.css`. Both render the same text.

## 4. What is compared

One shared case list is consumed by both entries, so a case cannot be added to one side only.

| Stage  | Cases                                                                                                                                                                                                                                           |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frame  | variants `window`, `button`, `field`, `status`, `outside`, `inside`, `well` x `shadow` false/true, with text `Aa 123`                                                                                                                           |
| Button | text `OK`; variants `default`, `raised`, `flat`, `thin`, `menu`; states and options `active`, `disabled`, `primary`, `square`, `fullWidth`, `size sm`, `size md`, `size lg`; focused default; focused flat; a button rendered inside a `<form>` |

The Frame stage is 14 cells by construction, 7 variants x 2 `shadow` values; the Button stage is
18. Both stages live in the same 800x600 document and are switched one at a time (`setStage`),
because stacking them would make the document 800x1200. Each stage is laid out in one fixed 4x5
grid of 200x120 cells inside that document, and one screenshot is taken per case cell.

## 5. Themes

The computed-style surface runs on every theme the reference exports: the 59 names in
`react95@4.0.0`'s `dist/themes`. `monochrome` is fork-only and empty, so it is excluded — comparing
it would compare a fork gap, not a parity question. The pixel surface runs on four of them:
`original`, `blackAndWhite`, `blue`, `candy`.

## 6. Capture protocol

Every stage is captured under the same conditions, so a difference between two runs cannot come
from the environment:

- `prefers-reduced-motion: reduce` and `color-scheme: light` on the browser context;
- transitions and animations disabled by an injected stylesheet;
- `document.fonts.ready` awaited in each frame, with both font weights asserted loaded;
- the stage switched by name (`setStage`) on both sides, one stage rendered into the 800x600
  document at a time, so the two stages never share a document;
- the theme switched by name on both sides, then asserted applied: each document reports the
  theme and stage it has committed through a `data-*` marker, so a read cannot race the render;
- two animation frames of settle after each theme or stage change, so the screenshot lands on a
  painted frame;
- one fixed 4x5 grid of 200x120 cells per stage, and one screenshot per case cell.

Both font weights are loaded explicitly, because the fixture text only requests weight 400: the
bold face is declared but never requested by layout, so without the explicit load a broken bold
file would go unnoticed. The assertion is not cosmetic. The text content is identical on both
sides, so a missing font face would otherwise surface as a pixel difference with no style
difference behind it.

Focused cases add the focus protocol above to the capture of both sides, and the reference stage
image is taken after every focus has been released, so no baseline carries a ring that only exists
because the capture asked for it.

## 7. Probe contract

Per case, the probe reads the computed styles of the subject element and of its `::before` and
`::after` pseudo-elements: display, box-sizing, position, width/height, padding and margin, border
widths/styles/colours, box-shadow, outline, colour, background, font family/size/weight/line-height,
letter-spacing, text-shadow, vertical-align, overflow, cursor, opacity, text-decoration, content,
plus `getBoundingClientRect`.

**Layer flattening.** `react95` draws Button bevels on `::before` and its focus ring on `::after`,
while the fork draws them on the element. A raw property-by-property comparison would therefore
report every button as different. The probe flattens the layers with one documented rule:

| Layer                                                               | Reference  | Fork    | Layer read                                                                 |
| ------------------------------------------------------------------- | ---------- | ------- | -------------------------------------------------------------------------- |
| Bevel: border colours/widths/styles, `border-radius` and box-shadow | `::before` | element | the element when its `border-top-width` is not `0px`, otherwise `::before` |
| Focus ring: outline                                                 | `::after`  | element | the element when its `outline-style` is not `none`, otherwise `::after`    |

`border-radius` sits on the bevel layer because the layer that draws the border also draws the
corner. It was read but not compared in the first version of the probe, so a radius-only
difference relied on the pixel surface; it now fails on the computed surface as
`bevel.borderRadius`.

The pixel comparison guards this flattening: a layer move that changes what is painted still fails
the pixel gate.

**Normalisation.** Seven normalisations run before comparison. Each one could hide a difference,
which is why each is written down.

| Normalisation                                              | What it could hide                                                                                                                                                                                                                        |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Collapse whitespace                                        | A real text-layout difference, not only the whitespace difference in the markup                                                                                                                                                           |
| Treat `transparent` as `rgba(0, 0, 0, 0)`                  | A colour that is written two ways but is not the same colour, if the spelling differs elsewhere too                                                                                                                                       |
| Compare box-shadow as an unordered set of top-level layers | A paint-order difference between layers that overlap                                                                                                                                                                                      |
| Treat `none` and the empty string as equal                 | A value that one side spells `none` and the other leaves unset while computing to something else                                                                                                                                          |
| Treat an outline whose style is `none` as absent           | Nothing painted, because it paints nothing: width, colour and offset normalise to `none` with it. The alternative is noise, because `outline-color` follows the text colour and would differ on every case that already differs in colour |
| Lowercase `font-family` and strip its quotes               | A quoted family name that is not the same family. The font assertion in the capture rig keeps the faces honest                                                                                                                            |
| Round geometry to 0.01px, relative to the case cell        | A sub-0.01px offset below the pixel gate's resolution, and the two documents' absolute page offsets, which differ by construction                                                                                                         |

The pixel gate is what keeps the normalisations honest: a normalisation that swallows a real
difference still shows up as painted pixels.

## 8. Differences, exceptions and reference images

Existing fork differences are recorded per case, keyed by case id, in
`test/visual/baselines/exceptions.json`. Each entry carries:

| Field           | Meaning                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------- |
| `owner`         | the task that owns the difference; `R95-10` owns Frame and Button                           |
| `justification` | one line, stating why the difference is accepted                                            |
| `computed`      | the differing computed-style keys, exactly as the probe names them (`bevel.borderTopWidth`) |
| `dom`           | the differing DOM paths, exactly as the tree diff names them (`root.attrs.type`)            |
| `a11y`          | whether an accessibility difference is recorded: a boolean, not a path                      |
| `maxDiffRatio`  | the largest differing-pixel ratio recorded for that case, before the platform budget        |

The check fails when a computed key or a DOM path that is not recorded appears, when an
accessibility difference is observed on a case whose `a11y` is not `true`, when a pixel ratio
exceeds the recorded maximum plus the platform budget, or when the exception file is missing. A
case with no entry tolerates nothing: it must be pixel-identical, and every observed difference
is unexpected. An exception whose differences have disappeared is reported under "Resolved
exceptions to remove" and points at the file to edit; it does not fail the run.

Recorded pixel maxima are rounded up to a 0.1% guard band, 24 pixels of a 200x120 cell. The cause
is measured: the outermost antialias column of `Aa 123` moves by 4 pixels on 8 cells between two
Chromium launches, which is 0.017% of the cell and would otherwise fail a recorded maximum equal
to the observed ratio on its own wobble. The band is far below a painted difference worth catching.

The same bound has a second part, a 1.00% cross-platform rasterisation budget, 240 pixels of the
cell. The maxima are recorded on macOS; CI runs the same pinned Chromium inside the Linux
container, and the first Linux run exceeded 19 of the 32 recorded maxima in one direction, with a
worst overshoot of 0.35 points (`button-raised-active` 4.65% against 4.30%; `frame-inside-shadow`
11.21% against 11.00%; `button-fullwidth` 23.16% against 23.10%) and 0 unexpected differences on
the computed, DOM and accessibility surfaces. The budget is about three times that worst
overshoot, and it is absolute rather than proportional because the overshoots do not scale with
the case's ratio: the worst was on a 4.30% case, while the 23.10% case overshot 0.06 points. A
fraction of the recorded maximum would allow the most where the drift is smallest. It applies
only to a case that has a recorded maximum, so a new case is still held to pixel-identity.

That budget was reasoned from the failed CI run, not measured in the container: the recording
machine has no Docker, so the Linux rasterisation cannot be reproduced locally. It is validated
by the next CI run, which either passes inside the budget or reports the residual overshoot to
record; nothing here claims the fix was proven in-container.

**Reference images.** Reference images for the four pixel themes are committed from the reference
side only. They act as a tolerant oracle, at most 5% differing pixels, because they are captured on
macOS while CI runs in the Linux container. The authoritative parity gate is the in-run comparison
of both sides in the same browser, which is platform-independent.

The tolerance is measured, not merely reasoned. The same tree, unchanged, renders 0.30–0.57% away
from the committed images in a different run or environment — measured on another machine, where
`check:visual` passed its own 5% drift gate while A6, at zero tolerance, failed on every image that
drifted. That is the same rasterisation difference that makes exact pixel bounds environment-bound
(see the pixel budget above), and it is why the committed-image comparison has exactly one
tolerance: `REFERENCE_DRIFT_TOLERANCE` in `harness/compare.mjs`, 5.00%, imported by both the gate
and the self-test's A6. A6 at zero tolerance was a second, stricter rule for the same comparison; in
CI — where the live render is the Linux container and the baselines are macOS images — it could
never pass once the gate did, so the proof would be stricter than the gate it exists to justify.
Exactness is asserted in-run instead, by A3 and A5 in the self-test (section 9), where two fresh
sessions in one environment must produce byte-identical reference cells and stage images. The CI run
has not validated this yet: the first one failed earlier, at `check:visual`, so A6 was never
exercised there.

## 9. Harness proof

Two properties have to be established before any diff is believed:

1. **Determinism.** Repeated reference captures in fresh contexts must be byte-identical, and their
   probe tables equal. The fork is held to the same probe equality and bounded at 8 pixels per cell
   on the pixel surface, because one glyph edge in the fork's unbordered Frame rasterises
   differently between Chromium launches. A harness that is not deterministic cannot distinguish a
   regression from noise.
2. **Mutation and isolation.** A deliberate style change injected into the fork document must fail
   the comparison and name the mutated case, while the reference probes stay unchanged. The second
   half is what proves the documents are isolated: a mutation that moved the reference numbers
   would mean the two sides share a document or a style scope.

As implemented, `npm run check:visual:self-test` is 15 assertions in four groups, run on the
check's own collection path (two independent sessions: fresh browser, context and page, one
build), so the proof cannot drift from the code the verdict comes from.

- **A, determinism (A1–A6).** The two sessions' probe tables must be deep-equal for the reference
  (A1) and for the fork (A2), 1888 records over 59 themes each. The 128 reference cell PNGs (A3)
  and the 8 reference stage images (A5) are compared byte-for-byte; the 128 fork cell PNGs (A4) are
  bounded at 8 pixels per cell of 24,000 (0.034%), and the assertion prints the worst cell so a
  regression to a large number stays visible while it passes. A6 additionally compares the live
  reference stage images with the committed baselines inside the gate's own 5.00% drift tolerance
  (`REFERENCE_DRIFT_TOLERANCE`): the baselines are recorded on macOS and the gate runs in the Linux
  container, and an exact A6 could never pass where the gate does, which would deadlock CI — the
  proof would be stricter than the gate it proves. A6 prints the worst image and its ratio, and a
  baseline stale beyond the tolerance still fails, naming every image over it. All six pass; A4
  reports 0 pixels on most launches and 4 pixels when the antialias column moves.
- **B, mutation and isolation (B1–B4).** One `(case, property)` pair that is not already recorded
  in the exception file is chosen (B1); injecting a recorded key would prove nothing, because the
  gate already expects it. One declaration is injected into the fork document only, with
  `!important`, as a frame-scoped `<style>` element. B2 asserts the fork probe reads it, B3 asserts
  that `applyExceptions` — the gate's own function — reports it as unexpected and does not resolve
  it, and B4 asserts the fork cell changes in pixels while the reference document's probe records
  stay byte-identical. The run recorded here mutated `frame-window`'s `font-size` from 16px to
  21px: 982 pixels (4.09%) of the fork cell changed, and all 14 reference records stayed put.
- **C, isolation structure (C1–C2).** Only the fork document carries `data-theme` (C1), and the two
  sides are different `Frame` objects with different document roots, each holding exactly one
  `#root` (C2), written with two distinct marks that would overwrite each other if the roots were
  shared.
- **D, the pixel budget (D1–D3).** Pure assertions on `applyExceptions` with the real exception
  file and one synthetic observation per case, no browser and no baseline. On a case with a
  recorded maximum, the measured CI overshoot (+0.35 points) passes (D1); the effective bound —
  recorded plus the 1.00% budget — passes at the boundary and fails one tenth of a point above it,
  with the unexpected entry carrying both numbers (D2). A case whose entry is removed from the
  file still fails at 0.1% differing pixels, so the budget is not a global allowance (D3).

The determinism split is worth stating precisely, because the two sides are not equally stable.
Each of the two sessions is its own Chromium launch. The reference side is byte-identical across
them: 8 stage images and 128 cell images, every run. The fork side is bounded at 8 pixels per cell
instead: 8 of its 128 cells — `frame-window` and `frame-field`, on all four pixel themes — can move
by 4 pixels, always in the outermost antialias column of `Aa 123`. That is the wobble the 0.1%
guard band exists for (section 8). The bound is measured, not assumed, and sits far below both the
gate's 24-pixel band and the smallest recorded cell ratio (2.00%, 480 pixels), so a real paint
regression still fails. `check:visual` is unaffected, because it captures both sides in one launch.

## 10. CI and scope

A separate `visual` job runs on `ubuntu-latest` with a 20-minute timeout, in the pinned Playwright
container
`mcr.microsoft.com/playwright:v1.66.0-noble@sha256:34fd38488e4367bb217f88795119f8f07eb2822ee8684d7f24d3430945319bbe`.
The digest is pinned on purpose: it fixes Chromium `160.0.8195.19`, the browser the reference
images were recorded with, so rendering does not move under a tag.

| Step                          | Command                                 |
| ----------------------------- | --------------------------------------- |
| Install root dependencies     | `npm ci`                                |
| Install the reference fixture | `npm ci --prefix test/visual/reference` |
| Compare both sides            | `npm run check:visual`                  |
| Prove the harness             | `npm run check:visual:self-test`        |

There is no `npx playwright install chromium` step: the container image ships the browser. The job
is separate from `test` because it needs the container image and a second dependency tree that the
unit suite does not, and because a visual failure has a different owner.

**Out of scope.**

| Excluded                            | Why                                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- |
| Browser engines other than Chromium | This record pins Chromium only; other engines would need their own reference captures           |
| Component behaviour                 | R95-10 owns behaviour; this comparison covers rendering only                                    |
| Theme token correctness             | R95-6 owns the tokens; a wrong token that renders identically on both sides is not visible here |
| Components not yet ported           | Each port task adds its own cases as it lands                                                   |
| The shipped bundle and tarball      | The fixture is dev-only; the reference never enters `src` or `dist`                             |

## 11. What the comparison found

The first full run recorded 32 cases: 509 differing computed keys, 18 DOM paths, 0 accessibility
differences and 32 pixel cases, all owned by R95-10. One defect explains most of it; the rest is
the port's unfinished variant work. In the table, values are fork vs reference.

**Layering explains most Frame differences.** The fork's component CSS lives in
`@layer components`/`@layer utilities`, while `styleReset` — still exported and still part of the
supported public surface — is unlayered. Unlayered declarations beat layered ones regardless of
specificity. `frame-window` matches `.border-window`, whose rule declares its 2px solid border
with the right colours, yet computes `border-top-width: 0px`, `border-style: none` and
`border-top-color: rgb(0, 0, 0)`, because `styleReset`'s `div { border: 0 }` wins. The reference
escapes it because styled-components injects its component CSS unlayered, after the reset. The
same split cancels the fork's focus ring: `styleReset` sets `button { outline: none }`, which beats
`focus-visible:focus-outline` in `@layer utilities`.

| Surface       | Cases          | What differs                                                                                                                                                                                                                                                                                                       |
| ------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Computed      | Frame, all 14  | `display: block` vs `inline-block`; no bevel (0px vs 2px on all four sides); background `transparent` vs `rgb(198, 198, 198)`, except `field`, which matches at `rgb(255, 255, 255)`; foreground `rgb(0, 0, 0)` vs `rgb(10, 10, 10)`; height 24px vs 28px; width fills the cell (168px) vs content width (50.53px) |
| Computed      | Button, all 18 | `position: static` vs `relative`; `padding-left`/`padding-right` 8px vs 10px; `font-family` `ui-sans-serif, system-ui, …` vs `ms_sans_serif, sans-serif`; `line-height: 24px` vs `normal`; width differs (default 42.27px vs 40.36px); `cursor: pointer` on the two disabled cases vs `default`                    |
| DOM           | Button, all 18 | no `type="button"` attribute: 18 DOM paths, and the only DOM difference the comparison found                                                                                                                                                                                                                       |
| Computed      | flat variant   | background `rgb(216, 216, 216)` vs `rgb(255, 255, 255)` on `button-flat` and `button-flat-focus`, width 22.27px vs 44.36px, padding 0 vs 10px, and a static `outline: 2px solid transparent` on the reference where the fork has none                                                                              |
| Pixels        | 2 focus cases  | the reference paints a 2px dotted `::after` ring; the fork's ring is cancelled by the layering defect above. Focusing changes 104–128 pixels of the reference cell and 0 pixels of the fork's, for `button-focus` and `button-flat-focus`                                                                          |
| Accessibility | 0 cases        | identical on all 32 cases (roles, names, disabled state), so the differences above are painting and structure, not semantics                                                                                                                                                                                       |
| Pixels        | all 32         | recorded maxima span 2.00% to 23.10%, worst `button-fullwidth`. Each is a known difference owned by R95-10, not a tolerance for regressions                                                                                                                                                                        |

The counts behind the table: 509 differing computed keys across 32 cases, 18 DOM paths across 18
cases, 0 accessibility cases, 32 pixel cases, 32 exception entries, and 8 reference images at
0.00% drift.

## Evidence

- Pins are recorded from the published artifact: `react95@4.0.0`, the tarball integrity
  `sha512-C/2Ecws+ShHMJa3/ki6d3ufCukEYyZ+up45NJhX+uecFh5sXNdkEX8bPZ4pKTGl0mSTMkiCJTGOJB1Gmf1W3dA==`
  and the downloaded tarball SHA-256
  `100e0ca3989c24bc41fae1d10098777173cb1f87cc4b6bef9a9326f3223336b5`.
- Counts: 59 reference themes; 4 pixel themes; 2 stages; 20 cells per 4x5 grid; 14 Frame cells by
  construction (7 variants x 2 `shadow` values) and 18 Button cells.
- Implemented counts, from the run recorded here: 32 cases, 509 differing computed keys, 18 DOM
  paths, 0 accessibility cases, 32 pixel cases, 32 exception entries, 8 reference images at 0.00%
  drift, Chromium `160.0.8195.19`. `npm run check:visual` exits 0 with 0 unexpected and 0 resolved.
- The self-test is 15 assertions and passes on every run recorded here, including runs in which A4
  measured the fork's 4-pixel glyph wobble; the reference assertions stay strict and the fork is
  bounded, as section 9 describes.
- Runtimes on the recording machine, wall clock including `npm` startup: `npm run check:visual`
  about 24 s, `npm run check:visual:self-test` about 45 s.
- The isolation argument is structural and measured: separate documents mean separate `:root`
  scopes and separate styled-components injection points, and C1, C2 and B4 in the self-test are
  the captures that would fail if it were untrue.
- Nothing was added to the repository by this record: no source code, no dependency, no
  `package.json` change.

## Limits

- Chromium only. Nothing here says anything about the other engines.
- One viewport, 800x600 at device scale factor 1. Layout at other sizes and at other scale factors
  is not compared.
- Pixels are compared on four themes. The other 55 themes are covered by computed styles only, so a
  painted difference with no computed-style difference survives on those themes.
- Probes are read unfocused. The focus ring is judged on the pixel surface for the two focused
  cases only; a focus style that differs without painting there is not seen.
- The fork-cell determinism allowance is 8 pixels per cell while the reference is byte-identical. It
  exists because one glyph edge in the fork's Frame rasterises differently between Chromium launches
  (measured: 4 pixels on 8 cells); the assertion prints the worst cell, so a regression to a large
  number stays visible, but the proof does not hold the fork to byte-identity.
- A case that is already known to differ tolerates up to its recorded pixel ratio plus the 1.00%
  platform budget. A regression that stays inside that band on an already-different case would not
  fail the gate, so the maxima are a record of the current gap, not a safety margin; for that class
  of change the computed and DOM surfaces are the guard. The bound is a macOS measurement with a
  Linux allowance reasoned from one failed run, not a container measurement.
- The committed images catch gross drift, more than 5%, and not a subtle change to the reference
  rendering; the gate's drift check and the self-test's A6 use the same tolerance. The gate's in-run
  comparison is what holds components to exact computed values; the images are the oracle's smoke
  check.
- The flattening rule and the seven normalisations are each capable of hiding a difference. The
  pixel gate reduces that risk on the four pixel themes; it does not remove it elsewhere.
- Committed reference images are captured on macOS and compared in the Linux container at a 5%
  tolerance, one shared constant (`REFERENCE_DRIFT_TOLERANCE`) for the gate and for A6. They are a
  smoke oracle, not the gate; the gate is the in-run two-sided comparison.
- The comparison covers Frame and Button only, the two families ported so far. Every other family
  is outside it until its port lands and adds cases.
- The comparison says nothing about behaviour, theme token correctness or the shipped artifacts,
  and the fixtures are dev-only.

## Addendum (2026-12-13): the Window stage

Everything above is the record as measured for Frame and Button; it is left as written. This
addendum records the third stage, added by R95-20 (`3be2d1a`), and supersedes the two lines
that said the comparison covered only the two families.

**A third stage.** `STAGES` is now `frame`, `button`, `window`, and `cases.mjs` carries seven
window cases. `layout.mjs` is untouched, so every committed Frame and Button baseline still
applies and each window cell sits in the same 4x5 grid.

| Case | Subject (the element all four surfaces read) | Tree |
| --- | --- | --- |
| `window` | the `Window` | header `Window`, content |
| `window-no-shadow` | the `Window` | `shadow: false` |
| `window-resizable` | the `Window` | `resizable` |
| `window-header` | the `WindowHeader` | active |
| `window-header-inactive` | the `WindowHeader` | `active: false` |
| `window-header-button` | the `Button` inside the header | header with a close button |
| `window-content` | the `WindowContent` | content with text |

A window case is a composed tree, not one element with props, so each case names its `subject`
and both fixtures build the tree from the same data (`props` for the Window, `header` for the
header and its button, `content` for the content). Total: **39 cases** — 14 Frame, 18 Button,
7 Window — and **12** committed reference stage images (4 pixel themes x 3 stages), with **156**
cell images per determinism session (39 cases x 4 pixel themes) instead of 128. The run recorded
here reports 0 differing computed keys across 0 cases, 0 DOM paths, 0 accessibility snapshots and
0 pixel cases.

**Exception owner is per case.** A case entry may carry `owner`; the seven window cases carry
`R95-20`. Everything else falls back to `DEFAULT_OWNER = 'R95-6'`, the task that owned the
comparison when those entries were recorded, and `--record` stamps the owner it actually used
into each entry and prints the set. Section 8's entry schema is unchanged; only the value of
`owner` is now derived from the case.

**`--record` works at parity.** The old guard refused a run in which nothing differed, because
agreement on every surface was the signature of a fixture rendering one bundle on both sides.
At parity that is the normal state, so the guard asserts the cause instead:
`assertDistinctBundles` requires the reference document to carry at least one styled-components
`style[data-styled]` tag and the fork document none, before a single image or entry is written.
One bundle pointed at both sides either loses those tags on the reference or gains them on the
fork, so the failure it used to catch still fails — read from where the isolation actually lives,
the same property C1 and C2 prove from the other side. `exceptions.json` is still empty.

**Zero-width bevel normalisation.** An eighth normalisation (section 7 lists seven) runs after
the layer flattening, and only when all four `bevel.border*Width` values are `0px`: the four
styles normalise to `none` and the four colours to `rgba(0, 0, 0, 0)`. It exists because the fork
ships Tailwind's preflight — `border: 0 solid` on every element and pseudo-element — while the
reference's reset lists elements only, so a subject with no bevel of its own reads `solid` on the
fork's `::before` and `none` on the reference's. That is a difference between two resets, not
between two components. What it could hide: a border that one side disables while the other
paints it. It cannot: the widths stay compared, and the rule only runs when every width is `0px`,
so a painted border still fails on width, style and colour. `D4` in the self-test proves exactly
that pair (0 differing keys on two unpainted bevels, 9 on the painted one) and runs on the probe's
own `normalise`, not a copy. The self-test is now **16** assertions: A1–A6, B1–B4, C1–C2, D1–D4.

**What the stage found.** Two defects, neither in Window, both fixed where they live and recorded
in `tasks/decisions/R95-20-window-family.md`: the header painted nothing on the 32 themes whose
`headerBackground` is a gradient, and a Button inside a bold header inherited the bold weight
because preflight sets `font: inherit` where the reference keeps the UA's `font: 400`.

## Addendum (2026-12-13): the Form stage

Everything above, including the Window addendum, is left as written; each records the totals it was
measured at. This addendum records the fourth stage, added by R95-15 (`be2bd07`), which brings the
comparison to every family the tree has ported so far.

**A fourth stage.** `STAGES` is now `frame`, `button`, `window`, `form`, and `cases.mjs` carries
thirteen form cases. A form case names the `component` to render (`textinput` or `groupbox`), the
`subject` the four surfaces read — the native field for a TextInput, because the component's wrapper
is a div — and its `props`, with optional `label` and `content` for the GroupBox legend and
children. Both fixtures build the identical tree from that data. `layout.mjs` is untouched, so every
committed Frame, Button and Window baseline still applies and each form cell takes a slot in the
same 4x5 grid.

| Case | Subject (the element all four surfaces read) | Tree |
| --- | --- | --- |
| `textinput-default` | the native `input` | `fullWidth`, `defaultValue: 'Aa 123'` |
| `textinput-auto` | the native `input` | `defaultValue` only, wrapper at content width |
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

There is no focus case: a focused text field shows a blinking caret, which makes the pixel surface
nondeterministic. Focus behaviour is the specs'.

Total: **52 cases** — 14 Frame, 18 Button, 7 Window, **13 Form** — and **16** committed reference
stage images (4 pixel themes x 4 stages), with **208** cell images per determinism session (52 cases
x 4 pixel themes) instead of 156. The run recorded here reports 0 differing computed keys across 0
cases, 0 DOM paths, 0 accessibility snapshots and 0 pixel cases, and `exceptions.json` is still
empty.

**Exception owner is per case.** The thirteen form cases carry `owner: 'R95-15'`. Everything else
keeps its owner or falls back to `DEFAULT_OWNER = 'R95-6'`, and `--record` stamps the owner it used
into each entry. Section 8's entry schema is unchanged.

**No new normalisation.** The eight of section 7 plus the Window addendum's zero-width bevel rule
are the whole set; nothing was added or widened for this stage. The self-test is unchanged at
**16** assertions (A1–A6, B1–B4, C1–C2, D1–D4) and reports `SELF-TEST: 16 PASS, 0 FAIL`, A5's
16 stage images, and A6 at 0.00% for every committed image.

**What the stage found.** Four differences, all reset differences rather than component decisions,
each one line here and recorded with its cause and fix in
`tasks/decisions/R95-15-textinput-groupbox.md`:

- The field's `line-height` was the document's 1.5 where the reference computes `normal` — preflight's
  `font: inherit` on form controls — which moved every field's text and made a `rows: 3` textarea
  88px against 70px. Fixed with `leading-[normal]`.
- The GroupBox fieldset's computed box was `168x60` against `132x24`: preflight's universal
  `border-box` where the reference's fieldset computes `content-box`. Fixed with `box-content`; the
  painted rect never moved.
- `.inset-surface::before` painted its 2px bevel 4px inside: the base-layer `* { box-sizing }` rule
  this record's Window addendum describes made the pseudo-element `border-box`, where the
  reference's `StyledScrollView:before` computes `content-box`. Fixed on the shared class, which is
  R95-4's.
- The placeholder colour was preflight's translucent `color-mix` (`oklab(… / 0.5)`) instead of the
  UA's `rgb(117, 117, 117)` — 485 differing pixels — because the reference has no placeholder rule.
  Fixed with an unlayered `color: revert` on the field's identity class.

## Addendum (2026-12-13): the Switch stage

Everything above, including both addenda, is left as written; each records the totals it was
measured at. This addendum records the fifth stage, added by R95-16 (`3403fe5`).

**A fifth stage.** `STAGES` is now `frame`, `button`, `window`, `form`, `switch`, and `cases.mjs`
carries fifteen switch cases. A switch case names the `component` (`radio` or `checkbox`) and its
`props`; its subject is the native `input` on both sides, which is where both libraries spread
their remaining props and where the fixtures put `data-subject`. The label text is the control's own
`label` prop, not children. `layout.mjs` is untouched, so every committed baseline still applies and
each switch cell takes a slot in the same 4x5 grid.

| Case | Subject | Props |
| --- | --- | --- |
| `radio-unchecked`, `radio-checked`, `radio-disabled`, `radio-checked-disabled`, `radio-flat`, `radio-flat-checked` | the native `input` | the state in the name; no `variant` means the default box |
| `radio-focus` | the native `input` | no props, focused |
| `checkbox-unchecked`, `checkbox-disabled`, `checkbox-flat` | the native `input` | the state in the name |
| `checkbox-checked`, `checkbox-checked-disabled`, `checkbox-flat-checked` | the native `input` | `checked: true` and `readOnly: true` |
| `checkbox-indeterminate` | the native `input` | `indeterminate: true`, which sets the native DOM property |
| `checkbox-focus` | the native `input` | no props, focused |

Total: **67 cases** — 14 Frame, 18 Button, 7 Window, 13 Form, **15 Switch** — and **20** committed
reference stage images (4 pixel themes x 5 stages), with **268** cell images per determinism session
(67 cases x 4 pixel themes) instead of 208. The run recorded here reports 0 differing computed keys,
0 DOM paths, 1 accessibility case and 2 pixel cases, all three recorded: `unexpected: 0`,
`known differences: 3 cases recorded (R95-16: 3)`.

**Three recorded differences, all owned by R95-16.** `radio-focus` and `checkbox-focus` differ in
pixels only (136 and 200 pixels, the painted ring): the reference's switch focus rule is emitted
with component-id selectors, so every theme's copy matches after a runtime theme sweep and
styled-components' rule-text dedupe leaves the last one added (violetDark, `rgb(197, 126, 206)`)
painting instead of the current theme's `materialText`. Style, width, offset and geometry match in
all 59 themes, and the fork paints the current theme. `checkbox-indeterminate` differs in
accessibility only: the fork sets the native `indeterminate` property — the port's requirement, and
asserted by its spec — so Chromium reports `checked=mixed`, while the reference passes only
`data-indeterminate` and stays unchecked. Nothing paints differently. This is the first stage whose
run ends with a non-empty exception file, and each entry says why in one line.

**No new normalisation.** The self-test is unchanged at **16** assertions (A1–A6, B1–B4, C1–C2,
D1–D4) and reports `SELF-TEST: 16 PASS, 0 FAIL`, A3's 268 reference cell PNGs and A5's 20 stage
images byte-identical across two fresh sessions, and A6 at 0.00% for every committed image.

**What the stage found.** Three reset differences, all fixed in `3666893` and recorded with their
cause and fix in `tasks/decisions/R95-16-radio-checkbox.md`: preflight's `border-box` shrank the
checkmark's `::after` by 65 pixels, the fork's focus rule carried an `outline-offset: -4px` the
reference's `focusOutline` never sets (4 pixels inside), and the hidden input inherited the label's
`font` and `color` through preflight where the reference's input keeps the UA control values.

## Addendum (2026-12-13): the Menu stage

Everything above, including all three addenda, is left as written; each records the totals it was
measured at. This addendum records the sixth stage, added by R95-13 (`00dd565`).

**A sixth stage.** `STAGES` is now `frame`, `button`, `window`, `form`, `switch`, `menu`, and
`cases.mjs` carries eleven menu cases. A menu case renders one tree: `listProps` go to the
`MenuList`, `items` is a list of `{ text, props, switch }` (a `switch` item renders
`<Checkbox label='Extra' />` as the item's content, which is where the label-in-menu reset R95-16
deferred is proven), `subject` is `'menu'` for the `ul` or `'menuitem'` for the `li` at
`subjectIndex`, and `focus` means the case is captured with that subject focused. `data-subject`
goes on the list or on that one item, and both fixtures build the identical tree from the same
data. `layout.mjs` is untouched, so every committed baseline still applies and each menu cell takes
a slot in the same 4x5 grid.

| Case | Subject | Tree |
| --- | --- | --- |
| `menu-list` | the `ul` | two `sm` items (`Open`, `Close`) |
| `menu-list-inline` | the `ul` | `inline`, three `sm` items |
| `menu-list-fullwidth` | the `ul` | `fullWidth`, two `sm` items |
| `menu-item-primary` | the first `li` | `Open` (`sm`, `primary`), then `Close` |
| `menu-item-disabled` | the second `li` | `Open`, then `Close` (`sm`, `disabled`) |
| `menu-item-square` | the `li` | one `square` item at the default `lg` size |
| `menu-item-size-sm`, `menu-item-size-md`, `menu-item-size-lg` | the `li` | one `sm`, `md` and `lg` item |
| `menu-list-focus` | the first `li` | two `sm` items, the first with `tabIndex: 0`, focused |
| `menu-item-switch` | the `li` | one item whose content is `Checkbox label='Extra'` |

Total: **78 cases** — 14 Frame, 18 Button, 7 Window, 13 Form, 15 Switch, **11 Menu** — and
**24** committed reference stage images (4 pixel themes x 6 stages), with **312** cell images per
determinism session (78 cases x 4 pixel themes) instead of 268. The run recorded here reports 0
differing computed keys, 13 DOM paths across 9 cases, 1 accessibility case and 2 pixel cases:
`unexpected: 0`, `resolved: 0`, `known differences: 12 cases recorded (R95-13: 9, R95-16: 3)`.

**Nine recorded differences, all owned by R95-13 and all DOM-only.** The port implements the
keyboard model the task asks for — a roving `tabindex`, `0` on the active item and `-1` on every
other enabled one — and `react95@4.0.0` sets no `tabindex` at all, because its own keyboard code is
commented out. So the DOM surface reports `attrs.tabindex` on nine cases: `menu-list` and
`menu-list-fullwidth` (two paths each), `menu-list-inline` (three), and one `root.attrs.tabindex`
on each of `menu-item-primary`, `menu-item-square`, `menu-item-size-sm`, `menu-item-size-md`,
`menu-item-size-lg` and `menu-item-switch`. Every one carries `maxDiffRatio: 0`, `computed: []` and
`a11y: false`: nothing paints differently, and the pixels, computed styles and accessibility tree
agree on all eleven cases. Two menu cases record nothing because they are at parity:
`menu-item-disabled`, where a disabled item has no `tabindex` on either side, and
`menu-list-focus`, which passes a consumer `tabIndex: 0` on the item it focuses because the
reference's item has none of its own — without it the reference side could not be focused the way
the case means.

**No new normalisation.** The eight of section 7 plus the Window addendum's zero-width bevel rule
are the whole set; nothing was added or widened for this stage. The self-test is still **16**
assertions (A1–A6, B1–B4, C1–C2, D1–D4) — its only change is the comment above A3 reading six
stages — and it reports `SELF-TEST: 16 PASS, 0 FAIL`, A3's 312 reference cell PNGs and A5's 24
stage images byte-identical across two fresh sessions, A1/A2's 4602 probe records over 59 themes,
and A6 at 0.00% for every committed image, the four new ones included.

**What the stage found.** No reset difference and no fork defect. It is the first stage whose
recorded differences come from implementing behaviour the reference lacks rather than from
divergence, and the first whose exception entries are all DOM-only; the reason each one is
accepted, and why the hover state is not captured at all, is in
`tasks/decisions/R95-13-menulist.md`.


## Addendum (2026-12-13): the reference determinism bound

Everything above, including all addenda, is left as written; each records the totals it was
measured at.

**What failed.** A3 and A5 held the reference to byte-equality across two fresh sessions. That
holds on macOS — this tree reports `SELF-TEST: 16 PASS, 0 FAIL` — and not in the pinned Linux CI
container. PR #22 reported:

```
FAIL A3 ... 1 of 268 PNGs differ (6 px in x=117..117, y=32..40): original/button/button-square-md
```

and PR #23 reported:

```
FAIL A3 ... 5 of 312 PNGs differ (original/frame/frame-inside-shadow, original/button/button-square-md, blackAndWhite/frame/..., blue/frame/..., candy/frame/...)
FAIL A5 ... 5 of 24 stage images differ
```

`check:visual` passed in both runs, and A1, A2, A4 (within the fork's 8 px), A6 and B–D passed.
The differing pixels are glyph edges: the probe tables are deep-equal (A1, A2), and the stage
failures are exactly the themes whose cells failed. The same tree is 16 PASS on macOS, so this is
the container's rasterisation, not a port difference.

**The bounds.** A3 now allows 16 px per cell and A5 allows 320 px per stage image
(`REFERENCE_CELL_PIXEL_BOUND`, `REFERENCE_STAGE_PIXEL_BOUND`, the latter 16 x 20). The worst CI
observation was 6 px in one 24,000 px cell, so 16 is more than 2.5x headroom and still below the
gate's own 24 px (0.1%) guard band: the bound tolerates nothing the gate calls painted. It is wider
than the fork's 8 px because the measurement is larger — the reference's React 18/styled-components
stack — and macOS cannot reproduce the container's rasterisation, so it cannot be tightened here. A
stage image is exactly the 4x5 grid (20 cells of 200x120 in 800x600), so 320 px is one rule, not
two numbers, and 0.067% of its 480,000 pixels.

**A7 keeps it a gate.** The new assertion takes a real reference cell from the first session,
re-encodes it unmutated and then mutated on the red byte of a prefix of its pixels, and compares
through the same function A3 and A5 use: 0 px passes, exactly 16 altered px passes, 17 fails, and a
10x10 block (100 px, 0.42% of the cell) fails. Widening the bound without making A7's expectations
agree therefore fails A7, which a constant compared against itself could not prove. The self-test
reports 17 PASS on this change.

**Not yet validated in CI.** macOS cannot reproduce the container's rasterisation, so the next CI
run is the real validation. The self-test reports 17 PASS on macOS; there is no CI result for this
change yet.

## Addendum (2026-12-14): the fork determinism bound

Everything above, including all addenda, is left as written; each records the totals it was
measured at.

**What failed.** A4 held the fork's cell PNGs to 8 px per cell between two fresh sessions. On this
tree it reported:

```
FAIL A4 fork cell PNGs differ by at most 8 px per cell between two fresh sessions: 3 of 404 fork cells differ by more than 8 px: original/button/button-default: 14 px, blackAndWhite/frame/frame-window: 14 px, candy/frame/frame-window: 14 px; worst is original/button/button-default (14 px in x=15..15, y=20..33)
```

A second run reported 5 cells — the same three plus `blackAndWhite/tooltip/tooltip-top` and
`candy/tooltip/tooltip-top`: the failing set varies between runs, the geometry does not.
`check:visual` and A1, A2, A3 (16 px), A5 (320 px) and A6 passed in the same run.

**What the pixels show.** The pair images under `test/visual/.out/self-test/determinism/fork/` hold
exactly 14 differing pixels, every one in the single column x=15, y=20..33, and the larger value is
235 in one session against 255 in the other — a faint antialias fringe against the cell background.
The columns either side are byte-identical between sessions, so no edge moved. A1/A2 pass: the two
sessions' probe tables, including `geometry.x/y/width/height` rounded to 0.01 px, are deep-equal,
so every element's geometry is identical across sessions and only one paint edge's coverage
differs. A synthetic 1 px horizontal shift of the same cell differs by 390–470 pixels, 28–34x the
observed count; a real layout move is nothing like this. 14 px is 0.058% of a 24,000 px cell.

**The bound.** `FORK_CELL_PIXEL_BOUND` is now 24 px (0.1%), the gate's own guard band: below it the
gate would not call a difference painted, so the bound tolerates nothing the gate would call
painted. The reference bound is untouched (A3/A5 stay at 16/320). The comparison is
`compareWithinForkBound`, the same shape as `compareWithinReferenceBound`, shared by A4 and A8.

**A8 keeps it a gate.** The new assertion takes a real fork cell from the first session and, like
A7, re-encodes it unmutated and then mutated on the red byte of a prefix of its pixels and of a
10x10 block, comparing through `compareWithinForkBound` at `FORK_CELL_PIXEL_BOUND`: identical copy
→ 0 within, exactly 24 altered px → within, 25 → over, 100 px block → over. A7 keeps its
16/17/100 expectations and shares the mutation table. The self-test reports 18 PASS.

**Not yet validated in CI.** macOS cannot reproduce the container's rasterisation, so the next CI
run is the real validation. The self-test reports 18 PASS on macOS; there is no CI result for this
change yet.

## Addendum (2026-12-14): the unrecorded pixel floor

Everything above, including all addenda, is left as written; each records the totals it was
measured at.

**What failed.** PR #28's `check:visual` failed once with:

```
UNEXPECTED frame-field: pixels 0.04% > 0.00%
```

Computed styles, DOM and a11y were 0, and the same commit passed on a rerun. `frame-field`
renders `Aa 123`, and the change only added scoped `.slider-*` classes, so nothing in the
component could have caused the 0.04%: it is the text-antialias wobble the determinism checks
already bound at 16 px on the reference and 24 px on the fork between fresh Chromium sessions
(14 px was the observed fork fringe, 0.058% of a 24,000 px cell). The fork-vs-reference
comparison had no recorded pixel maximum for that case, so it still held the case to byte
identity (`0.00%`) and failed on the wobble.

**The rule.** `PIXEL_FLOOR_RATIO` is `24 / 24000` (0.10%, 24 px of a 24,000 px cell), the
gate's own guard band, not a component tolerance. In `applyExceptions` the effective pixel
bound is `recordedRatio > 0 ? recordedRatio + PIXEL_PLATFORM_TOLERANCE : PIXEL_FLOOR_RATIO`.
A case with no exception entry, and a case whose entry records other surfaces with
`maxDiffRatio: 0`, both have no recorded pixel maximum and get the floor. Exactly 24 px passes
(`>` stays the failure test); anything above 0.10% still fails. Recorded maxima keep their
existing maximum plus 1.00 pp (`PIXEL_PLATFORM_TOLERANCE`, 240 px of the cell) cross-platform
budget. The computed, DOM and a11y rules and the comparison normalisations are unchanged.

**Visibility.** `applyExceptions` returns a third map, `withinFloor`, for every case with no
recorded pixel maximum whose ratio is above 0 but within the floor: `{ stage, pixels }` with
`maxDiffRatio: 0` and `allowedRatio: PIXEL_FLOOR_RATIO`. The report carries it in `summary`
and in a "Within the pixel floor" table (`case | stage | differing | ratio | allowed`), and
`printSummary` prints each case as `WITHIN FLOOR <case>: <differing>/<total> px (<ratio>, floor
0.10%)` plus `within floor: N cases`, so a creeping change is visible while it passes. Cases
with a recorded maximum are already known differences and are not repeated there.

**D3 proves the floor.** With the case's exception entry removed, D3 mutates a real fork cell
from the first session through `comparePixels` at the gate's default options and feeds the
resulting numbers to `applyExceptions`: 24 altered px (0.10%) passes and is reported in
`withinFloor` with 24 differing pixels, 25 altered px (0.104%) fails as a pixel difference
carrying `maxDiffRatio: 0` and `allowedRatio === PIXEL_FLOOR_RATIO`, and a 10x10 block
(100 px, 0.42%) fails. The self-test still reports 18 assertions (A1–A8, B1–B4, C1–C2,
D1–D4); D1 and D2 are unchanged.
