# PORT-148 Frame `raised` variant — decision record

Date 2026-12-27. Task PORT-148. `Frame` gains an additive `raised` variant that
maps to `border-raised`, so the Clippy phone dock in yethranayeh.github.io can
use the raised Windows 95 panel with the material background and no button
semantics instead of working around with `variant='button'`. Existing variants,
deprecated aliases and the default are unchanged, so existing output does not
change.

## 1. Why

The Clippy phone dock in yethranayeh.github.io needs the raised Windows 95
bevel panel, but today only `variant='button'` produces `border-raised`, which
misleadingly reads as button semantics for a non-interactive dock. A named
`raised` variant makes the intent explicit.

## 2. Public API

- `frameVariants` in `src/Frame/Frame.tsx` adds `raised: 'border-raised'` in the
  `variant` map alongside the existing entries; deprecated aliases `outside`,
  `inside` and `well` keep their classes, and the default stays `window`.
- `frameVariants({ variant: 'raised' })` and `FrameProps['variant']` include
  `raised`. No new exports and no package export changes.
- Base classes already supply `bg-material` and `text-material-text`; `Frame`
  renders a `div` (never a `button`) with no `role` or `type`.

## 3. Reference parity

The published `react95@4.0.0` falls through to the button/raised bevel for an
unknown variant, so `raised` matches the reference. Two visual cases,
`frame-raised` and `frame-raised-shadow`, were added to `test/visual/cases.mjs`
(Frame stage now 16 cases, still in its 4x5 grid); four reference frame
baselines were re-recorded, and no `frame-raised` entry appears in
`exceptions.json`.

## 4. Tests, story and docs

- `src/Frame/Frame.spec.tsx`: expected variant map includes
  `raised: ['border-raised']`, plus a test that `<Frame variant='raised'>`
  renders a non-interactive `DIV` with `border-raised` and `bg-material`, no
  `role` and no `type`.
- `src/Frame/Frame.stories.tsx`: `Raised` story (`Raised.story.name = 'raised'`)
  shows `<Frame variant='raised' shadow>`; `Default` unchanged.
- `test/visual/README.md` counts updated (181 cases, 16 Frame,
  `6 of 181 pixel cases`); `test/visual/harness/capture.mjs` labels updated to
  16. No README or docs section added, because README/docs do not document
  `Frame` variants.

## 5. Verification

- Component check: `npx vitest run src/Frame/Frame.spec.tsx` — passes.
- Coordinator repo checks: `build`, `lint`, `typescript`, `test`, `check:api`,
  `check:consumer`, `check:package`, `check:visual`, `size`,
  `build-storybook`.
- Reference baselines updated with `npm run check:visual -- --record`; the four
  changed `test/visual/baselines/reference/*/frame.png` images are kept and
  `exceptions.json` is restored to its committed human justifications.
