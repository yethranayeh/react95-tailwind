# Agent Notes

> **Read the Zinn board (project R95) first.** `tasks/phase-*` are historical,
> pre-Tailwind-plan specs; this file is agent-facing context, not the plan. Use
> `zinn task list R95` and `zinn task view R95-x`, and let the board win any conflict.

## Current state (commit `7e1f59b`, 2026-12-12)

The tree has **28 component families** (directories under `src`, excluding `assets`,
`common`, `legacy`, `TailwindTheme`):

- **2 converted and verified:** `Frame` and `Button`. R95-10 closed their rendering, focus and
  form differences against `react95@4.0.0`; see
  `tasks/decisions/R95-10-frame-button-parity.md`.
- **26 pending.** 37 implementation `.ts`/`.tsx` files still import `styled-components`
  (stories and specs excluded), and `npm run check:migration` reports `2/28`. Beyond
  `Frame` and `Button`, these families have source on disk but are not reachable from
  the package root; R95-26 owns completing the barrel.
- **Converted is not verified.** Frame and Button parity and behaviour are tracked in
  R95-10, which needs R95-4 and R95-8.
- **Shared styles are stubs.** Eight helpers in `src/common/index.ts` return `''`:
  `createDisabledTextStyles`, `createBoxStyles`, `createHatchedBackground`,
  `createFlatBoxStyles`, `createBorderStyles`, `createWellBorderStyles`, `focusOutline`,
  `createScrollbars`. R95-4 owns the repair.
- **Themes:** `src/TailwindTheme/themes.ts` is the source of truth: 60 themes with literal colour
  values, 59 from `react95@4.0.0` plus fork-only `monochrome`. `npm run themes` generates
  `src/TailwindTheme/tokens.css` (60 populated `[data-theme=...]` blocks, `original` as
  `:root:not([data-theme]), [data-theme="original"]`), and `npm run check:themes` fails on drift.
  `src/TailwindTheme/tokens.ts` is gone; the `Theme` type has `name` plus 30 colour fields.
  R95-6 closed the repair.
- **Tests: toolchain plus three ported suites.** `npm test` runs Vitest (jsdom, Testing
  Library, jest-dom, user-event) in non-watch mode over the suites that `test/suites.ts`
  marks ported: `src/Frame/Frame.spec.tsx`, `src/Button/Button.spec.tsx` and
  `src/TailwindTheme/ThemeProvider.spec.tsx`. The other 36 spec files (39 on disk: the 38
  inherited ones plus the `ThemeProvider` suite) are listed there as pending, each with the board
  task that ports it, and are excluded before collection so a broken import cannot abort the run.
  `test/suite-inventory.spec.ts` fails when the lists and the spec files on disk
  drift apart; porting a suite means making it pass, moving its entry into `portedSuites`
  and deleting the pending entry. Storybook stays absent: `src` still holds 28 story files
  (26 mention `styled-components`), `.storybook/` is the old webpack-era config, and there
  is no `storybook` script. `test/utils.tsx` now uses the local `ThemeProvider` instead of
  `styled-components`.
- **Type check scope:** `npm run typescript` covers 23 production `src` files only;
  pending families, `src/legacy`, stories and specs are outside the program. The build
  emits `dist/index.mjs`, `index.cjs`, `index.css`, `index.d.ts` and 22 `.d.ts` files in
  total.
- **Public API surface is pinned.** `scripts/api-surface.json` records the root exports of
  `react95@4.0.0` (58 values, 52 types, base commit `871d533`) and classifies every one as
  supported, pending under its owning task, or an absent replacement. `npm run check:api`
  fails when the built ESM, CJS or declaration surface drifts from that manifest, and
  `scripts/check-api.mjs` self-tests that a missing supported name is caught.
- **R95-8 is implemented.** `test/visual/` holds a dev-only comparison against `react95@4.0.0`
  (isolated React 18 fixture, two same-origin iframes, 32 cases, 59 themes). It reports 0
  computed-style differences, 0 DOM differences, 0 accessibility differences and 0 pixel cases,
  and `test/visual/baselines/exceptions.json` is empty today. R95-10 closed the Frame and Button
  port; R95-6 closed the last 211 colour keys, which followed the theme selector.

## Next work

- **R95-4** (TODO): implement the shared Win95 styles and inset surface — this is what
  turns the stub helpers into behaviour.
- **R95-7** (TODO): choose the interaction layer and prove popup positioning.
- **R95-10** (Review): Frame and Button parity is committed. The 211 colour keys it was waiting on
  are closed by R95-6 (`8577da9`); `check:visual` now reports 0 differences.

## Key information for future agents

- **Authoring conventions:** all new components use `class-variance-authority` (CVA) for
  variants and the `cn` utility (`src/common/utils/index.ts`) to merge classes; use
  `React.forwardRef`; implement the `as` polymorphic prop for element/component
  injection; the incoming `className` prop must always be merged last with `cn`.
- **Style engine:** `src/common/styleEngine.ts` really does export `borderStyleMap`
  (`window` → `border-window`, etc.), and `src/common/index.ts` really does export the
  `shadow` and `insetShadow` strings. The helper functions beside them are stubs that
  return `''` until R95-4 lands — do not rely on their output.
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
  components compose it (e.g. `WindowHeader`, `ColorInput`, `NumberInput`), so keep it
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

`npm test` covers the three ported suites only; the 36 pending suites and every story still run nothing.

`npm run check:visual` needs the reference fixture and a browser on a first run:
`npm ci --prefix test/visual/reference` and `npx playwright install chromium`. The pinned Playwright
container ships the browser, so CI runs only the fixture install.
