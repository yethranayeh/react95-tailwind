# Agent Notes

> **Read the Zinn board (project R95) first.** `tasks/phase-*` are historical,
> pre-Tailwind-plan specs; this file is agent-facing context, not the plan. Use
> `zinn task list R95` and `zinn task view R95-x`, and let the board win any conflict.

## Current state (commit `82b92c6`, 2026-12-13)

The tree has **28 component families** (directories under `src`, excluding `assets`,
`common`, `legacy`, `TailwindTheme`):

- **8 converted and verified:** `Frame`, `Button`, the `Window` family (`Window`,
  `WindowHeader`, `WindowContent`), `TextInput`, `GroupBox`, `Radio`, `Checkbox` and the
  `MenuList` family (`MenuList`, `MenuListItem`). R95-10 closed the Frame and Button rendering,
  focus and form differences against `react95@4.0.0`; R95-20 closed the Window family's, R95-15
  the form family's, R95-16 the switch family's and R95-13 the menu family's; see
  `tasks/decisions/R95-10-frame-button-parity.md`,
  `tasks/decisions/R95-20-window-family.md`,
  `tasks/decisions/R95-15-textinput-groupbox.md`,
  `tasks/decisions/R95-16-radio-checkbox.md` and
  `tasks/decisions/R95-13-menulist.md`.
- **20 pending.** 28 implementation `.ts`/`.tsx` files still import `styled-components` (stories
  and specs excluded), and `npm run check:migration` reports `8/28`. Beyond the eight families
  above, these families have source on disk but are not reachable from the package root; R95-26
  owns completing the barrel.
- **Converted is not verified by itself.** A family with Tailwind source has not been checked
  against the reference until its port task says so: R95-10 verified Frame and Button, R95-20 the
  Window family, R95-15 TextInput and GroupBox, R95-16 Radio and Checkbox and R95-13 the MenuList
  family, and all of them needed R95-4 and R95-8.
- **Shared styles are implemented (R95-4).** `src/common/index.ts` returns real class names:
  `createDisabledTextStyles()` → `text-disabled`; `createBoxStyles()` → `box-border
  inline-block` plus the background/foreground classes (`material`/`materialText` by default);
  `createHatchedBackground()` → `bg-hatched` (its old colour and pixel-size parameters are
  accepted and ignored until R95-18/R95-23 move their call sites); `createFlatBoxStyles()`
  → the flat box classes; `createBorderStyles()` → `border-w95` plus the bevel from
  `borderStyleMap`/`invertedBorderStyleMap`; `createWellBorderStyles()` → the same through
  `style: 'status'`, inverted (deprecated); `focusOutline()` → `focus-outline`;
  `createScrollbars()` → `custom-scrollbar`/`custom-scrollbar-flat`; `createInsetSurface()` →
  `inset-surface`/`inset-surface-shadow`. `shadow` and `insetShadow` are the real shadow strings.
  Two corrections came with R95-15: `.inset-surface::before` is `content-box` (the reference's
  `StyledScrollView:before` computes that, and the base-layer `*` rule had made it `border-box`,
  which painted the 2px bevel 4px inside), and `.textinput-field::placeholder` is an unlayered
  `color: revert`, because preflight paints a translucent `color-mix` where the reference shows the
  UA placeholder colour. R95-16 added three of the same kind: the checkmark's `::after` is
  `box-content`, the switch focus ring drops the `outline-offset: -4px` the reference never sets,
  and the hidden switch input is `[font:revert] [color:revert]`.
- **Themes:** `src/TailwindTheme/themes.ts` is the source of truth: 60 themes with literal colour
  values, 59 from `react95@4.0.0` plus fork-only `monochrome`. `npm run themes` generates
  `src/TailwindTheme/tokens.css` (60 populated `[data-theme=...]` blocks, `original` as
  `:root:not([data-theme]), [data-theme="original"]`), and `npm run check:themes` fails on drift.
  `src/TailwindTheme/tokens.ts` is gone; the `Theme` type has `name` plus 30 colour fields.
  R95-6 closed the repair.
- **Tests: toolchain plus twelve ported suites.** `npm test` runs Vitest (jsdom, Testing
  Library, jest-dom, user-event) in non-watch mode over the suites that `test/suites.ts`
  marks ported: `src/Frame/Frame.spec.tsx`, `src/Button/Button.spec.tsx`,
  `src/TailwindTheme/ThemeProvider.spec.tsx`, the three Window suites
  (`src/Window/Window.spec.tsx`, `WindowHeader.spec.tsx`, `WindowContent.spec.tsx`),
  `src/TextInput/TextInput.spec.tsx`, `src/GroupBox/GroupBox.spec.tsx`,
  `src/Radio/Radio.spec.tsx`, `src/Checkbox/Checkbox.spec.tsx`,
  `src/MenuList/MenuList.spec.tsx` and `src/MenuList/MenuListItem.spec.tsx`. That is
  **13 files and 190 tests** including `test/suite-inventory.spec.ts` (`MenuList` 31 and
  `MenuListItem` 19 of them). The other 27 spec files
  (39 on disk) are listed there as pending, each with the board task that ports it, and are
  excluded before collection so a broken import cannot abort the run.
  `test/suite-inventory.spec.ts` fails when the lists and the spec files on disk
  drift apart; porting a suite means making it pass, moving its entry into `portedSuites`
  and deleting the pending entry. Storybook 10.6 now runs on the Vite builder: `src` holds 29
  story files (14 mention `styled-components`), `npm run storybook` starts it and
  `npm run build-storybook` makes the static build. Only Frame and Button are discovered;
  `Button.unported.stories.tsx`, the docs MDX and the other stories stay out of discovery until
  their tasks restore them. `test/utils.tsx` now uses the local `ThemeProvider` instead of
  `styled-components`.
- **Type check scope:** `npm run typescript` covers 39 production `src` files only;
  pending families, `src/legacy`, stories and specs are outside the program. The build
  emits `dist/index.mjs` (176.77 kB), `index.cjs` (104.74 kB), `index.css` (109.43 kB),
  `index.d.ts` and 38 `.d.ts` files in total.
- **Public API surface is pinned.** `scripts/api-surface.json` records the root exports of
  `react95@4.0.0` (58 values, 52 types, base commit `871d533`) and classifies every one as
  supported, pending under its owning task, or an absent replacement; `npm run check:api` now
  reports `Supported: 16 values, 23 types` and `Pending: 82 names (41 values, 41 types)`. The
  check fails when the built ESM, CJS or declaration surface drifts from that manifest, and
  `scripts/check-api.mjs` self-tests that a missing supported name is caught.
- **R95-8 is implemented.** `test/visual/` holds a dev-only comparison against `react95@4.0.0`
  (isolated React 18 fixture, two same-origin iframes, 78 cases in 6 stages, 59 themes). It
  reports 0 unexpected computed-style, DOM and pixel differences and 12 recorded cases in
  `test/visual/baselines/exceptions.json`: nine R95-13 entries are DOM-only (the roving
  `tabindex` the menu port requires, which the reference never sets) and three R95-16 entries
  are the two switch focus cases, which differ in pixels only, and `checkbox-indeterminate`,
  which differs in accessibility only. The committed set is 24 reference stage images, and one
  determinism session compares 312 cell images. R95-10 closed the Frame and Button port, R95-20
  the Window family's, R95-15 the form family's, R95-16 the switch family's and R95-13 the menu
  family's; R95-6
  closed the last 211 colour keys, which followed the theme selector.

## Next work

- **R95-5** (Review): Storybook 10.6 runs on the Vite builder with Frame and Button discovered,
  the preview loads the library CSS, the Themes panel drives the provider's `data-theme`, and the
  static build runs in CI; committed and awaiting lead review;
  `tasks/decisions/R95-5-storybook.md` is the record.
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
- **R95-13** (Review): `MenuList` and `MenuListItem` are ported with a keyboard model the
  reference never had (roving tabindex, arrows/Home/End, 500 ms typeahead, Enter and space
  activating through the item's click, Escape left to the consumer), specced, storied and compared
  in a sixth visual stage, committed and awaiting lead review;
  `tasks/decisions/R95-13-menulist.md` is the record. Its nine visual exceptions are DOM-only
  `.attrs.tabindex` paths — nothing paints differently — and the reference's own `tabindex` code is
  commented out, so the entries are the port's requirement rather than drift.
- **R95-16** (Review): `Radio` and `Checkbox` are ported onto a shared `SwitchBase`, specced,
  storied and compared, committed and awaiting lead review;
  `tasks/decisions/R95-16-radio-checkbox.md` is the record. Three differences remain recorded in
  `test/visual/baselines/exceptions.json`: the two focus cases differ in ring colour only (the
  reference's deduped theme rule paints violetDark after a runtime sweep) and
  `checkbox-indeterminate` differs in accessibility only, because the fork sets the native
  `indeterminate` property the reference omits. The label-in-menu rule it deferred (a switch label
  inside `MenuListItem`: `margin: 0`, `height: 100%`, inverted colour on hover) has since landed
  with R95-13, as the unlayered `.menu-list-item .switch-label` rules in `components.css`.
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
npm run storybook
npm run build-storybook
npm run check:api
npm run check:package
npm run check:consumer
npm run check:migration
npm run check:visual
npm run check:visual:self-test
```

`npm test` covers the twelve ported suites only; the 27 pending suites and every story still run nothing.

`npm run check:visual` needs the reference fixture and a browser on a first run:
`npm ci --prefix test/visual/reference` and `npx playwright install chromium`. The pinned Playwright
container ships the browser, so CI runs only the fixture install.
