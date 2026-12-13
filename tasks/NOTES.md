# Agent Notes

> **Read the Zinn board (project R95) first.** `tasks/phase-*` are historical,
> pre-Tailwind-plan specs; this file is agent-facing context, not the plan. Use
> `zinn task list R95` and `zinn task view R95-x`, and let the board win any conflict.

## Current state (commit `be2bd07`, 2026-12-13)

The tree has **28 component families** (directories under `src`, excluding `assets`,
`common`, `legacy`, `TailwindTheme`):

- **5 converted and verified:** `Frame`, `Button`, the `Window` family (`Window`,
  `WindowHeader`, `WindowContent`), `TextInput` and `GroupBox`. R95-10 closed the Frame and Button
  rendering, focus and form differences against `react95@4.0.0`; R95-20 closed the Window
  family's and R95-15 the form family's; see
  `tasks/decisions/R95-10-frame-button-parity.md`,
  `tasks/decisions/R95-20-window-family.md` and
  `tasks/decisions/R95-15-textinput-groupbox.md`.
- **23 pending.** 32 implementation `.ts`/`.tsx` files still import `styled-components` (stories
  and specs excluded), and `npm run check:migration` reports `5/28`. Beyond the five families
  above, these families have source on disk but are not reachable from the package root; R95-26
  owns completing the barrel.
- **Converted is not verified by itself.** A family with Tailwind source has not been checked
  against the reference until its port task says so: R95-10 verified Frame and Button, R95-20 the
  Window family and R95-15 TextInput and GroupBox, and all of them needed R95-4 and R95-8.
- **Shared styles are implemented (R95-4).** `src/common/index.ts` returns real class names:
  `createDisabledTextStyles()` → `text-disabled`; `createBoxStyles()` → `box-border
  inline-block` plus the background/foreground classes (`material`/`materialText` by default);
  `createHatchedBackground()` → `bg-hatched` (its old colour and pixel-size parameters are
  accepted and ignored until R95-16/R95-18/R95-23 move their call sites); `createFlatBoxStyles()`
  → the flat box classes; `createBorderStyles()` → `border-w95` plus the bevel from
  `borderStyleMap`/`invertedBorderStyleMap`; `createWellBorderStyles()` → the same through
  `style: 'status'`, inverted (deprecated); `focusOutline()` → `focus-outline`;
  `createScrollbars()` → `custom-scrollbar`/`custom-scrollbar-flat`; `createInsetSurface()` →
  `inset-surface`/`inset-surface-shadow`. `shadow` and `insetShadow` are the real shadow strings.
  Two corrections came with R95-15: `.inset-surface::before` is `content-box` (the reference's
  `StyledScrollView:before` computes that, and the base-layer `*` rule had made it `border-box`,
  which painted the 2px bevel 4px inside), and `.textinput-field::placeholder` is an unlayered
  `color: revert`, because preflight paints a translucent `color-mix` where the reference shows the
  UA placeholder colour.
- **Themes:** `src/TailwindTheme/themes.ts` is the source of truth: 60 themes with literal colour
  values, 59 from `react95@4.0.0` plus fork-only `monochrome`. `npm run themes` generates
  `src/TailwindTheme/tokens.css` (60 populated `[data-theme=...]` blocks, `original` as
  `:root:not([data-theme]), [data-theme="original"]`), and `npm run check:themes` fails on drift.
  `src/TailwindTheme/tokens.ts` is gone; the `Theme` type has `name` plus 30 colour fields.
  R95-6 closed the repair.
- **Tests: toolchain plus eight ported suites.** `npm test` runs Vitest (jsdom, Testing
  Library, jest-dom, user-event) in non-watch mode over the suites that `test/suites.ts`
  marks ported: `src/Frame/Frame.spec.tsx`, `src/Button/Button.spec.tsx`,
  `src/TailwindTheme/ThemeProvider.spec.tsx`, the three Window suites
  (`src/Window/Window.spec.tsx`, `WindowHeader.spec.tsx`, `WindowContent.spec.tsx`),
  `src/TextInput/TextInput.spec.tsx` and `src/GroupBox/GroupBox.spec.tsx`. That is
  **9 files and 98 tests** including `test/suite-inventory.spec.ts`. The other 31 spec files
  (39 on disk) are listed there as pending, each with the board task that ports it, and are
  excluded before collection so a broken import cannot abort the run.
  `test/suite-inventory.spec.ts` fails when the lists and the spec files on disk
  drift apart; porting a suite means making it pass, moving its entry into `portedSuites`
  and deleting the pending entry. Storybook stays absent: `src` still holds 28 story files
  (23 mention `styled-components`), `.storybook/` is the old webpack-era config, and there
  is no `storybook` script. `test/utils.tsx` now uses the local `ThemeProvider` instead of
  `styled-components`.
- **Type check scope:** `npm run typescript` covers 31 production `src` files only;
  pending families, `src/legacy`, stories and specs are outside the program. The build
  emits `dist/index.mjs` (165.74 kB), `index.cjs` (96.75 kB), `index.css` (105.04 kB),
  `index.d.ts` and 30 `.d.ts` files in total.
- **Public API surface is pinned.** `scripts/api-surface.json` records the root exports of
  `react95@4.0.0` (58 values, 52 types, base commit `871d533`) and classifies every one as
  supported, pending under its owning task, or an absent replacement; `npm run check:api` now
  reports `Supported: 12 values, 19 types` and `Pending: 90 names (45 values, 45 types)`. The
  check fails when the built ESM, CJS or declaration surface drifts from that manifest, and
  `scripts/check-api.mjs` self-tests that a missing supported name is caught.
- **R95-8 is implemented.** `test/visual/` holds a dev-only comparison against `react95@4.0.0`
  (isolated React 18 fixture, two same-origin iframes, 52 cases in 4 stages, 59 themes). It
  reports 0 computed-style differences, 0 DOM differences, 0 accessibility differences and 0
  pixel cases, and `test/visual/baselines/exceptions.json` is empty today. The committed set is
  16 reference stage images, and one determinism session compares 208 cell images. R95-10 closed
  the Frame and Button port, R95-20 the Window family's and R95-15 the form family's; R95-6
  closed the last 211 colour keys, which followed the theme selector.

## Next work

- **R95-4** (Done): the shared Win95 styles and the inset surface are implemented; the helpers
  return class names rather than `''`, so nothing waits on them any more.
- **R95-7** (Done): the interaction layer is chosen and popup positioning is proven.
- **R95-20** (Review): the Window family is ported, specced and compared, committed and awaiting
  lead review; `tasks/decisions/R95-20-window-family.md` is the record. The drag and resize hooks
  on its passive grip are R95-30's, and the story's menu strip is a `Frame` until R95-12 ports
  `Toolbar`.
- **R95-15** (Review): `TextInput` and `GroupBox` are ported, specced, storied and compared,
  committed and awaiting lead review; `tasks/decisions/R95-15-textinput-groupbox.md` is the record.
  The `multiline` prop is still spread onto the field, as the reference does, so React logs a
  dev-only unknown-attribute warning; the DOM is unchanged.
- **R95-10** (Done): Frame and Button parity is committed. The 211 colour keys it was waiting on
  are closed by R95-6 (`8577da9`); `check:visual` now reports 0 differences.
- **R95-6** (Review): theme generation, scoped switching and server rendering are repaired;
  `tasks/decisions/R95-6-theme-repair.md` is the record.

## Key information for future agents

- **Authoring conventions:** all new components use `class-variance-authority` (CVA) for
  variants and the `cn` utility (`src/common/utils/index.ts`) to merge classes; use
  `React.forwardRef`; implement the `as` polymorphic prop for element/component
  injection; the incoming `className` prop must always be merged last with `cn`.
- **Style engine:** `src/common/styleEngine.ts` exports `borderStyleMap` (`window` →
  `border-window`, etc.) and its inverted counterpart, so `createBorderStyles()` returns a real
  bevel. `src/common/index.ts` exports the `shadow` and `insetShadow` strings and the class-name
  helpers listed above; none of them returns `''` any more (R95-4).
- **Tailwind v4 tokens:** custom colours and shadows live in `src/global.css`. Changeable
  tokens are CSS custom properties prefixed `--t-` and are mapped to `--color-*` in the
  `@theme` block.
- **Theme switching:** `src/TailwindTheme/ThemeProvider.tsx` renders its own scope element with
  `display: contents` and `data-theme`; it never writes `document.documentElement`, so a nested
  provider themes only its subtree, and a document-wide theme (plus first paint) is the
  consumer's `data-theme` on `<html>`. `useTheme()` returns `{ theme, setTheme }` with the
  resolved `Theme` object (literal colours), and `setTheme` takes a name or an object. Generated
  ids now come from `React.useId` (`src/common/hooks/useId.ts`), so they look like `_r_0_` /
  `_R_0_` (React 19), not the old `:r0:` form.
- **`StyledButton`:** exported from `src/Button/Button.tsx` alongside `Button`. Pending
  components compose it (e.g. `ColorInput`, `NumberInput`, `Select`), so keep it
  exported through the conversion.
- **Runtime:** React and React DOM peer floors are `>= 19.0.0`; dev packages are
  React/React DOM 19.3.1, `@types/react` 19.3.3 and `@types/react-dom` 19.3.0 (R95-2).
  The historical React 18 / `>= 16.8.0` lines in tasks 01 and 10 are superseded; their
  bodies stay untouched.
- **Circular references:** do not use Tailwind theme variables (e.g. `--color-canvas`)
  inside the `@theme` block to define other variables; use the underlying `--t-*`
  properties instead.
- **Layering:** `styleReset` now sits in `@layer base` (R95-10), so its declarations no
  longer cancel the Frame bevel or the Button focus ring; components and utilities stay layered, so
  consumer utilities still win, and unlayered consumer CSS still wins over the reset.

## Commands

```sh
npm test
npm run test:watch
npm run lint
npm run typescript
npm run build
npm run check:api
npm run check:package
npm run check:consumer
npm run check:migration
npm run check:visual
npm run check:visual:self-test
```

`npm test` covers the eight ported suites only; the 31 pending suites and every story still run nothing.

`npm run check:visual` needs the reference fixture and a browser on a first run:
`npm ci --prefix test/visual/reference` and `npx playwright install chromium`. The pinned Playwright
container ships the browser, so CI runs only the fixture install.
