# R95-5 Storybook — decision record

Date 2026-12-14. Task R95-5. Branch `r95-5-storybook` from `2499b9e` (origin/master). This
record says which Storybook version runs and why, what the configuration and theme picker look
like, which stories are discovered, what the build and CI change, what the run measures, and
what stays open.

Commits, in order, on top of `2499b9e`:

| Commit    | Subject                                                            |
| --------- | ------------------------------------------------------------------ |
| `4d9df0c` | feat(storybook): port Frame and Button stories to local components |
| `92391d1` | build(storybook): run Storybook 10 on the Vite builder             |
| `a7186c7` | ci(storybook): build the static Storybook                          |
| `ba8a2d3` | fix(storybook): load React in the manager theme picker             |

## 1. Version decision

Storybook is **10.6.10**, built on `@storybook/react-vite` 10.6.10, because it supports the
repo's Vite 5.4.21 and React 19.3.1 unchanged. Storybook 11 requires Vite `>= 6.3`/7/8 and
would add a Vite upgrade outside this task. The lead made this call (R95-5#2 comment).

## 2. Configuration

- `.storybook/main.ts` is now ESM (`export default`), uses
  `framework: { name: '@storybook/react-vite', options: {} }`, and lists only
  `../src/Frame/Frame.stories.tsx` and `../src/Button/Button.stories.tsx`. There is no
  `webpackFinal`, no react95 alias, no `@storybook/addon-storysource` or
  `@storybook/addon-essentials` (both gone at 10), and no docs/MDX discovery.
- `.storybook/preview.ts` imports `../src/global.css`, the library CSS: Tailwind, tokens,
  borders, components and fonts.
- `.storybook/decorators/withGlobalStyle.tsx` replaces the styled-components
  `createGlobalStyle` with `<style>{styleReset}</style>` and the Story.
- `package.json` adds the `storybook` and `build-storybook` scripts and the two
  devDependencies; `.gitignore` adds `/storybook-static`.

## 3. Theme picker

The manager panel id is `react95/themes/panel`, registered in `.storybook/manager.ts` via
`storybook/manager-api`. `ThemeList` and `ThemeButton` use `useGlobals`; choosing a theme calls
`updateGlobals({ theme: name })`.

The preview decorator (`theme-picker/ThemeProvider.tsx`) also uses `useGlobals` and wraps the
story in the library `ThemeProvider` from `src/TailwindTheme/ThemeProvider`, so the provider's
`data-theme` scope and context are the preview theme. `initialGlobals` is
`{ theme: 'original' }`.

The manager bundle uses the classic JSX runtime: the panel crashed with
`ReferenceError: React is not defined` until `import React from 'react'` was added to
`register.tsx`, `ThemeList.tsx` and `ThemeButton.tsx` (`ba8a2d3`).

## 4. Stories

`Button.stories.tsx` now imports `./Button`, keeps only Default and Raised, and reproduces the
old wrapper margins with a scoped `<style>` block. Flat and Thin moved to
`src/Button/Button.unported.stories.tsx` because they need Toolbar (R95-12), ScrollView
(R95-14) and Separator (R95-11); that file is intentionally not in the discovery list.

Story counts moved to **29 story files, 14 mention styled-components** (28 and 15 before: one
file added, Button no longer mentions styled-components).

## 5. Build and CI

`.github/workflows/ci.yml` test job adds `Build Storybook` (`npm run build-storybook`) after
`Build library`.

## 6. Verification

Every command below exited 0 on the final tree.

| Command                          | Result                                                                                                                                                                                                           |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`                   | clean                                                                                                                                                                                                            |
| `npm run typescript`             | clean, 58 src files in program                                                                                                                                                                                   |
| `npm test`                       | 21 files, 420 tests                                                                                                                                                                                              |
| `npm run build`                  | `dist/index.mjs` 252.08 kB (gzip 52.65), `dist/index.cjs` 154.57 kB (gzip 41.40), `dist/index.css` 119.65 kB (gzip 30.74)                                                                                        |
| `npm run check:api`              | `Supported: 24 values, 33 types`; `Pending: 64 names (33 values, 31 types)`; self-test PASS                                                                                                                      |
| `npm run check:package`          | PASS, `Consumer types: OK`                                                                                                                                                                                       |
| `npm run check:consumer`         | PASS for cjs and esm, including SSR of Frame/Button/ThemeProvider                                                                                                                                                |
| `npm run check:migration`        | `13/28 families`, `29 story files, 14 mention styled-components`, `39 specs, 0`, `58 src files`, `Leakage check PASSED`                                                                                          |
| `npm run check:themes`           | `tokens.css is up to date (60 themes)`                                                                                                                                                                           |
| `npm run check:theme`            | 19 assertions passed                                                                                                                                                                                             |
| `npm run check:visual`           | 119 cases, 11 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19, 0 differing computed keys, 173 DOM paths across 37 cases, 11 a11y cases, 2 of 119 pixel cases, 0 unexpected, 0 resolved, 40 known, PASS |
| `npm run check:visual:self-test` | 18 PASS, 0 FAIL                                                                                                                                                                                                  |
| `npm run build-storybook`        | `Storybook build completed successfully`; `storybook-static/index.json` lists exactly `controls-button--default`, `controls-button--raised`, `layout-frame--default`                                             |

Runtime verification was done twice, on the dev server on :6007 and on
`python3 -m http.server` over `storybook-static` on :8800, with Playwright. The Frame story
renders its text and the window Frame computes `rgb(198, 198, 198)` with a 2px `solid`
`rgb(223, 223, 223)` top bevel. Button Default and Raised each show the same 8 buttons
(`Default, Primary, Disabled, Active, ♻︎, Full width, Size small, Size large`). Selecting `blue`
in the Themes panel changes the scope from `data-theme="original"` to `data-theme="blue"` and
the first button from `rgb(198, 198, 198)` to `rgb(166, 202, 240)`. There were no page or
console errors on either server.

## 7. Open and follow-ups

- Only Frame and Button are discovered. The other 27 story files and the four
  `docs/*.stories.mdx` stay out of discovery; each port task restores its own story, and
  R95-12 adds a Toolbar story.
- `Button.unported.stories.tsx` cannot be built until Toolbar/ScrollView/Separator land; it is
  the restore point for Flat/Thin.
- The static build runs in the `test` CI job but is not deployed or published.
- Storybook 10 uses the classic JSX runtime in manager entries; new manager `.tsx` files need
  `import React from 'react'`.
- Stories have no interaction/a11y assertions; the build plus the manual Playwright pass are
  the only gates.
