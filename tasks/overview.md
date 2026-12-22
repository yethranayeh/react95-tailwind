# React95 Tailwind Rewrite -- Status Overview

> Goal: Fork the `react95@4` library (styled-components) and rewrite every component
> using Tailwind v4 utilities and CSS custom properties. Zero styled-components. Zero
> runtime CSS-in-JS. Same public API, same Win95 look.

> **The Zinn board (project R95) is the active plan.** Every `tasks/phase-*` file is a
> historical, pre-Tailwind-plan specification and is superseded by the board. Read the
> board, not the phase files, before starting work:
>
> ```sh
> zinn task list R95
> zinn task view R95-x
> ```
>
> This overview only records what the tree measured at the commit below. When the board
> and a phase file disagree, the board wins.

## Verified state

> Measured at commit `882c83f` on 2026-12-16, on `r95-23-progress-counter` (from `master`
> `ac3dddf`) after R95-23, with no families pending. Every figure below comes from
> the commands listed in this file's companion notes, not from the old plan.

### Conversion

- **28 component families** are directories under `src` (excluding `assets`, `common`,
  `legacy`, `TailwindTheme`).
- **28 are converted and verified:** `Frame`, `Button`, the `Window` family (`Window`,
  `WindowHeader`, `WindowContent`), `TextInput`, `GroupBox`, `ColorInput`, `NumberInput`,
  `DatePicker`, `Radio`, `Checkbox`, the
  `MenuList` family (`MenuList`, `MenuListItem`), the `Select` family (`Select`,
  `SelectNative`), the `Tabs` family (`Tabs`, `Tab`, `TabBody`), the `Tooltip` family
  (`Tooltip`), the `Slider` family (`Slider`), the `TreeView` family (`TreeView`), the
  `Toolbar` family (`Toolbar`), the `AppBar` family (`AppBar`), the `ScrollView` family
  (`ScrollView`), the `Table` family (`Table`, `TableBody`, `TableDataCell`, `TableHead`,
  `TableHeadCell`, `TableRow`), the `ProgressBar` family (`ProgressBar`), the `Counter`
  family (`Counter`), and the
  primitives `Anchor`, `Separator`, `Handle`, `Avatar`, `Monitor` and `Hourglass`. Their
  Tailwind source exists and rendering parity is measured; R95-10, R95-20, R95-15, R95-16,
  R95-13, R95-17, R95-21, R95-22, R95-18, R95-24, R95-11, R95-12, R95-14, R95-19, R95-25 and R95-23 own the records.
- **0 families are pending.** **0** implementation `.ts`/`.tsx` files import `styled-components`
  (stories and specs excluded).
- `npm run check:migration` reports `Progress: 28/28 families migrated`,
  `Stories (reported separately): 29 files, 0 mention styled-components`,
  `Specs (reported separately): 40 files, 0 mention styled-components`,
  `Compiler scope: in sync (108 src files covered)` and `Leakage check PASSED.`
- **The package root exports every ported family and the ported legacy shims.** `src/index.ts`
  exports `styleReset`, `createScrollbars` and `createInsetSurface`, `ThemeProvider` and
  `useTheme`, `ThemeName`, the shared types, all 28 family barrels (`Frame`, `Button`,
  `GroupBox`, `TextInput`, `ColorInput`, `NumberInput`, `DatePicker`, `Radio`, `Checkbox`, `Window`, `MenuList`, `Select`, `Tabs`,
  `Tooltip`, `Slider`, `TreeView`, `Monitor`, `Hourglass`, `Anchor`, `Separator`, `Handle`,
  `Avatar`, `Toolbar`, `AppBar`, `ScrollView`, the `Table` family, `Counter` and `ProgressBar`),
  and `src/legacy/index.ts`, which root-exports the eleven deprecated aliases whose targets are
  ported (`Bar`, `Cutout`, `Desktop`, `Divider`, `Fieldset`, `List`, `ListItem`, `NumberField`,
  `Panel`, `TextField`, `Tree`) with their props types. `Progress`/`ProgressProps` are deprecated
  aliases exported from the `ProgressBar` barrel (`src/ProgressBar/index.ts`), not a legacy file;
  `StyledListItem` is absent. The barrel is complete: all 28 families plus 11 legacy aliases and
  `Progress`/`ProgressProps`. R95-26 owns the barrel; R95-23 owns the ProgressBar/Counter addition.

### Runtime

- React and React DOM peer floors are `>= 19.0.0`; the dev packages are React/React DOM
  19.3.1 and `@types/react` 19.3.3, `@types/react-dom` 19.3.0 (R95-2).
- The historical React 18 / `>= 16.8.0` lines in tasks 01 and 10 are superseded. Their
  bodies stay untouched.

### Shared styles

`src/common/index.ts` returns class names, and R95-4 implemented the set:

| Export | Returns |
| --- | --- |
| `createDisabledTextStyles()` | `text-disabled` |
| `createBoxStyles({ background, color })` | `box-border inline-block` plus the background and foreground classes from `backgroundClassMap` / `foregroundClassMap` (`material` / `materialText` by default) |
| `createHatchedBackground()` | `bg-hatched`; the texture's colours and pixel size are the `--w95-hatch-*` variables, and the old parameters are accepted and ignored until their call sites move (R95-18, R95-23) |
| `createFlatBoxStyles()` | the flat box: `relative box-border inline-block bg-canvas text-material-text border-2 border-canvas outline-2 outline-flat-dark outline-offset-[-4px]` |
| `createBorderStyles({ style, invert })` | `border-w95` plus the bevel from `borderStyleMap` / `invertedBorderStyleMap` in `src/common/styleEngine.ts` |
| `focusOutline()` | `focus-outline` |
| `createScrollbars(variant)` | `custom-scrollbar`, plus `custom-scrollbar-flat` for `'flat'` |
| `createInsetSurface({ shadow })` | `inset-surface`, plus `inset-surface-shadow`; its `::before` bevel is `content-box`, as the reference's `StyledScrollView:before` computes (R95-15) |

`shadow` (`4px 4px 10px 0 rgba(0, 0, 0, 0.35)`) and `insetShadow`
(`inset 2px 2px 3px rgba(0,0,0,0.2)`) are the real strings the names promise.

### Themes

- `src/TailwindTheme/themes.ts` is the source of truth: **60** themes with literal colour values,
  the 59 from `react95@4.0.0` plus fork-only `monochrome`, derived from `original` by luminance.
- `npm run themes` generates `src/TailwindTheme/tokens.css`: **60** populated
  `[data-theme=...]` blocks, with `original` as
  `:root:not([data-theme]), [data-theme="original"]`. `npm run check:themes` fails on drift.
- `src/TailwindTheme/tokens.ts` is gone: the hook returns a `Theme` object, not a name.
- The `Theme` type in `src/types.ts` has `name` plus **30** colour fields, the reference's 31.
- R95-6 closed the repair; `tasks/decisions/R95-6-theme-repair.md` says why the selector and the
  provider look the way they do.

### Subcomponents

Ten subcomponents belong to the intended public surface: `WindowHeader`,
`WindowContent`, `Tab`, `TabBody`, `MenuListItem`, `TableBody`, `TableDataCell`,
`TableHead`, `TableHeadCell`, `TableRow`. All ten are now root-reachable through their family
barrels.

### Public API

`scripts/api-surface.json` pins the 110 published names of `react95@4.0.0` and classifies every
one as supported, pending under its owning task, or an absent replacement; all 110 reference
names remain fully classified. `npm run check:api` reports **`Supported: 58 values, 65 types`**,
**`Additions: 17 names (4 values, 13 types)`**, **`Replacements: 4 absent`** and
**`Pending: 0 names (0 values, 0 types)`**, and fails when the built ESM, CJS or declaration
surface drifts from it. The barrel is complete for all 28 ported families; `Progress`/`ProgressProps`
are deprecated aliases exported from the `ProgressBar` barrel, eleven legacy shims are
root-reachable, the `createScrollbars` and `createInsetSurface` helpers are exported, and
`StyledListItem` is absent. R95-9 owns the inventory; `tasks/decisions/R95-9-api-inventory.md`
says what moved and when, and `tasks/decisions/R95-26-api-surface.md` records this task.

### Legacy aliases

**11 legacy shim files** in `src/legacy` (`index.ts` is the barrel that re-exports them) export
**11 names** and their 11 props types; `Progress`/`ProgressProps` are not a file — they are
deprecated aliases exported from the `ProgressBar` barrel (`src/ProgressBar/index.ts`). All
eleven files — `Bar`, `Cutout`, `Desktop`, `Divider`,
`Fieldset`, `List`, `ListItem`, `NumberField`, `Panel`, `TextField` and `Tree` — are root-reachable.
`StyledListItem` is removed and absent by contract. See the mapping table below.

### Build

`npm run build` emits `dist/index.mjs` (221.01 kB, gzip 56.57), `dist/index.cjs` (180.13 kB,
gzip 51.52), `dist/index.css` (129.74 kB, gzip 32.24) and `dist/index.d.ts`, plus
`dist/global.css.d.ts` — **107** `.d.ts` files in total under `dist` (84 before R95-26).

`npm run typescript` type-checks **108 `src` files**: production source only. Stories and specs
are outside the program; `src/legacy` is inside it.

### CI

`.github/workflows/ci.yml` runs, in order: install (`npm ci`), lint, type check, test, build
library, build Storybook, check the public API surface, verify package artifacts, consumer smoke
test, check migration status.

A second job, `visual`, runs `npm run check:visual` and `npm run check:visual:self-test` in the
pinned Playwright container, after `npm ci` and `npm ci --prefix test/visual/reference`. It
compares the fork against `react95@4.0.0` and proves the harness that does the comparing; the
browser comes from the container image.

### Tests and stories

Specs run through `npm test`; stories still run nothing. `src` holds **28** `*.stories.tsx`
files plus `Select.stories.data.ts` (**29** story files, **0** mention styled-components) and
**40** `*.spec.*` files. `npm test` (Vitest) runs **41 files and 651 tests**: the forty
ported suites — Frame, Button, `ThemeProvider`, the three Window suites (`Window`,
`WindowHeader`, `WindowContent`), `TextInput`, `GroupBox`, `ColorInput`, `NumberInput`, `DatePicker`, `Radio`, `Checkbox`, `MenuList`,
`MenuListItem`, `Select`, `SelectNative`, `Tabs`, `Tab`, `TabBody`, `Tooltip`, `Slider`,
`TreeView`, `Anchor`, `Separator`, `Handle`, `Avatar`, `Monitor`, `Hourglass`, `AppBar`,
`Toolbar`, `ScrollView`, `Table`, `TableBody`, `TableDataCell`, `TableHead`, `TableHeadCell`,
`TableRow`, `Counter` and `ProgressBar` — plus
`test/suite-inventory.spec.ts`. No spec file is pending in `test/suites.ts`.
Storybook 10.6 runs on `@storybook/react-vite`; `npm run storybook` and `npm run build-storybook`
are the scripts. All 28 ported story files are discovered, producing **48 story ids**:
`controls-button--default`, `controls-button--flat`, `controls-button--raised`,
`controls-button--thin`, `controls-checkbox--default`, `controls-checkbox--flat`,
`controls-colorinput--default`, `controls-colorinput--flat`,
`controls-groupbox--default`, `controls-groupbox--flat`, `controls-groupbox--toggle-example`,
`controls-handle--default`, `controls-menulist--default`, `controls-numberinput--default`,
`controls-numberinput--flat`, `controls-progressbar--default`, `controls-progressbar--hide-value`,
`controls-progressbar--tile`, `controls-radio--default`,
`controls-radio--flat`, `controls-select--custom-display-formatting`, `controls-select--default`,
`controls-select--flat`, `controls-slider--default`, `controls-slider--flat`,
`controls-table--default`, `controls-tabs--default`, `controls-tabs--multi-row`,
`controls-textinput--default`, `controls-textinput--flat`, `controls-tooltip--default`,
`controls-treeview--basic`, `controls-treeview--controlled`, `controls-treeview--disabled`,
`controls-treeview--disabled-tree-items`, `datepicker-unstable--default`, `environment-appbar--default`,
`environment-window--default`, `layout-frame--default`, `layout-scrollview--default`,
`layout-separator--default`, `layout-toolbar--default`, `layout-toolbar--no-padding`,
`other-avatar--default`, `other-counter--default`, `other-hourglass--default`, `other-monitor--default` and
`typography-anchor--default`. The preview loads the library CSS and the Themes panel drives the
provider's `data-theme`. `Button`'s Flat and Thin stories are restored in
`Button.stories.tsx` (the old `Button.unported.stories.tsx` is deleted). The docs MDX
stays out, and `Select.stories.data.ts` is data, not a discovery entry;
`tasks/decisions/R95-5-storybook.md` is the record and
`tasks/decisions/R95-26-api-surface.md` covers the discovery change; `tasks/decisions/R95-23-progress-counter.md`
records the Counter and ProgressBar stories. `test/utils.tsx` uses the
local `ThemeProvider`.

The visual comparison exists separately from `npm test`: `test/visual/` renders the ported
families against `react95@4.0.0` in two same-origin iframes and compares computed styles, pixels,
DOM and an accessibility snapshot for each case. It reports **179 cases in 17 stages** (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select, 9 Tabs, 5 Tooltip, 9 Slider,
9 TreeView, 11 Primitives, 9 Toolbar and AppBar, 9 Table and ScrollView, 14 Inputs,
4 DatePicker and 13 Display: 7 ProgressBar + 6 Counter), 0 unexpected
differences with **81 recorded**
exceptions (R95-11: 3, R95-12: 4, R95-13: 9, R95-14: 3, R95-16: 3, R95-17: 6, R95-18: 2,
R95-19: 14, R95-21: 6, R95-22: 5, R95-23: 13, R95-24: 9, R95-25: 4), and commits
**68** reference stage images; see
`tasks/decisions/R95-8-visual-comparison.md` for the
method, `tasks/decisions/R95-20-window-family.md` for the Window stage,
`tasks/decisions/R95-15-textinput-groupbox.md` for the Form stage,
`tasks/decisions/R95-16-radio-checkbox.md` for the Switch stage,
`tasks/decisions/R95-13-menulist.md` for the Menu stage,
`tasks/decisions/R95-17-select.md` for the Select stage,
`tasks/decisions/R95-21-tabs.md` for the Tabs stage,
`tasks/decisions/R95-22-tooltip.md` for the Tooltip stage,
`tasks/decisions/R95-18-slider.md` for the Slider stage,
`tasks/decisions/R95-24-treeview.md` for the TreeView stage and
`tasks/decisions/R95-11-primitives.md` for the Primitives stage,
`tasks/decisions/R95-12-toolbar.md` for the Toolbar stage,
`tasks/decisions/R95-14-table-scrollview.md` for the Table stage,
`tasks/decisions/R95-19-number-color-input.md` for the Inputs stage,
`tasks/decisions/R95-25-datepicker.md` for the DatePicker stage and
`tasks/decisions/R95-23-progress-counter.md` for the Display stage. It measures rendering parity
for the twenty-eight ported families — it does not verify behaviour or theme-token correctness.

## Status vocabulary

- **Converted** — Tailwind source exists for the family. Parity is **unverified**.
- **Verified** — behaviour and visuals have been checked against `react95@4`
  (R95-8 for the comparison method, R95-10 for Frame and Button, R95-20 for the Window family,
  R95-15 for TextInput and GroupBox, R95-16 for Radio and Checkbox, R95-13 for the MenuList
  family, R95-17 for Select and SelectNative, R95-21 for the Tabs family, R95-22 for Tooltip,
  R95-18 for Slider, R95-24 for TreeView, R95-11 for Anchor, Separator, Handle, Avatar,
  Monitor and Hourglass, R95-12 for Toolbar and AppBar, R95-14 for ScrollView and the Table
  family, R95-19 for ColorInput and NumberInput, R95-25 for DatePicker, R95-23 for
  Counter and ProgressBar).
- **Complete** — Done on the Zinn board.

The old "Complete" in the phase docs only ever meant "the source work described in that
file was done"; it never meant verified parity or test coverage. Tasks 03-05 now read
`Reopened` to retract those claims: when they were retracted 03's helpers were stubs and 04-05
had source conversions only. R95-4 has since implemented the helpers (table above) and R95-10,
R95-20, R95-15, R95-16, R95-13, R95-17, R95-21, R95-22, R95-18, R95-24, R95-11, R95-12,
R95-14, R95-19, R95-25 and R95-23 have verified Frame, Button, the Window family, TextInput, GroupBox, ColorInput, NumberInput, DatePicker, Radio, Checkbox, the
MenuList family, the Select family, the Tabs family, the Tooltip family, the Slider family, the
TreeView family, the primitives Anchor, Separator, Handle, Avatar, Monitor and Hourglass, the
Toolbar and AppBar families, ScrollView and the Table family, and Counter and ProgressBar.

## Historical specs and replacements

| Phase file | Board task(s) |
| ---------- | ------------- |
| [01-project-setup.md](phase-1-scaffold/01-project-setup.md) | R95-1, R95-2 |
| [02-theme-tokens.md](phase-1-scaffold/02-theme-tokens.md) | R95-6 |
| [03-style-engine.md](phase-2-primitives/03-style-engine.md) | R95-4 |
| [04-frame.md](phase-2-primitives/04-frame.md) | R95-10 (+ R95-4 for shared styles) |
| [05-button.md](phase-2-primitives/05-button.md) | R95-10 (+ R95-4 for shared styles) |
| [06-simple-batch.md](phase-3-components/06-simple-batch.md) | R95-11, R95-12 |
| [07-form-components.md](phase-3-components/07-form-components.md) | R95-15, R95-16, R95-17, R95-18 |
| [08-containers.md](phase-3-components/08-containers.md) | R95-12, R95-13, R95-14, R95-20, R95-21, R95-22 |
| [09-complex-batch.md](phase-3-components/09-complex-batch.md) | R95-19, R95-23, R95-24, R95-25 |
| [10-build.md](phase-4-build/10-build.md) | R95-1, R95-9, R95-26 |
| [11-legacy-migration.md](phase-4-build/11-legacy-migration.md) | R95-3, R95-5, R95-26 |
| [12-verification.md](phase-4-build/12-verification.md) | R95-8, R95-29 |

## Legacy aliases

Taken from `src/legacy`, which is authoritative (task 11's table is not):

| Legacy file | Exports | Now |
| ----------- | ------- | --- |
| `Bar.tsx` | `Bar`, `BarProps` | `Handle`, `HandleProps` |
| `Cutout.tsx` | `Cutout`, `CutoutProps` | `ScrollView`, `ScrollViewProps` |
| `Desktop.tsx` | `Desktop`, `DesktopProps` | `Monitor`, `MonitorProps` |
| `Divider.tsx` | `Divider`, `DividerProps` | `Separator`, `SeparatorProps` |
| `Fieldset.tsx` | `Fieldset`, `FieldsetProps` | `GroupBox`, `GroupBoxProps` |
| `List.tsx` | `List`, `ListProps` | `MenuList`, `MenuListProps` |
| `ListItem.tsx` | `ListItem`, `ListItemProps` | `MenuListItem`, `MenuListItemProps` |
| `NumberField.tsx` | `NumberField`, `NumberFieldProps` | `NumberInput`, `NumberInputProps` |
| `Panel.tsx` | `Panel`, `PanelProps` | `Frame`, `FrameProps` |
| `Progress.tsx` (deleted; aliases exported from `src/ProgressBar/index.ts`) | `Progress`, `ProgressProps` | `ProgressBar`, `ProgressBarProps` |
| `TextField.tsx` | `TextField`, `TextFieldProps` | `TextInput`, `TextInputProps` |
| `Tree.tsx` | `Tree`, `TreeProps<T>` | `TreeView`, `TreeViewProps<T>` |

All 11 legacy shim files are root-reachable (`Bar`, `Cutout`, `Desktop`, `Divider`,
`Fieldset`, `List`, `ListItem`, `NumberField`, `Panel`, `TextField`, `Tree`); `Progress` and
`ProgressProps` are deprecated aliases exported from the `ProgressBar` barrel
(`src/ProgressBar/index.ts`), not a legacy file. `StyledListItem` was removed
from `ListItem.tsx` in R95-26: it re-exported a `StyledMenuListItem` that `MenuList` never
exported, so the file did not compile, and R95-9 section 4 records the name as absent with no
1.0 replacement. Task 11's mapping (`Bar` → `AppBar`, `Cutout` → `Frame`,
`Desktop` → a bare `div`) does not match the code and is deliberately left untouched as a
historical phase body. R95-26 owns the API and aliases.

## Structure note

The old "31 components" figure is not reproducible from the tree. The verified structure
is **28 families + 10 subcomponents + 11 legacy shim files**, plus `Progress`/`ProgressProps`
exported from the `ProgressBar` barrel.

## Visual preservation rule

No component visual should change. The entire Win95 look (3D borders, hatched
backgrounds, focus outlines, scrollbar styling, hover/active/disabled states) must render
identically to the original `react95@4` library. If a diff looks different, it's a bug.

## Board snapshot (2026-12-22)

`react95-tailwind` **1.0.0** is released: the version bump, release docs and PR #41 are on
`master` (`b7549a4`), and the npm-install guide updates landed in PR #42 (`082105a`).

From `zinn task list R95`:

- **Done (31):** R95-1, R95-2, R95-3, R95-4, R95-5, R95-6, R95-7, R95-8, R95-9, R95-10,
  R95-11, R95-12, R95-13, R95-14, R95-15, R95-16, R95-17, R95-18, R95-19, R95-20, R95-21, R95-22, R95-23,
  R95-24, R95-25, R95-26, R95-27, R95-28, R95-29, R95-32 and R95-34 (release 1.0.0).
- **Doing:** none. **Review:** none.
- **Backlog (3):** R95-30, R95-31 and R95-33, all flagged Deferred (R95-30/R95-31 optional;
  R95-33 is the DatePicker graduation owner decision).

## Agent conventions

Moved from `tasks/NOTES.md`:

- **Questions for the owner:** when a task is blocked on a decision only the owner can make, file
  the question as its own task in Review, with the options and a recommendation, and make the
  blocked task depend on it. The owner answers there and moves it to Done. Decisions the lead can
  make stay comments on the task.
- **Authoring conventions:** all new components use `class-variance-authority` (CVA) for
  variants and the `cn` utility (`src/common/utils/index.ts`) to merge classes; use
  `React.forwardRef`; implement the `as` polymorphic prop for element/component
  injection; the incoming `className` prop must always be merged last with `cn`.
- **Style engine:** `src/common/styleEngine.ts` exports `borderStyleMap` (`window` →
  `border-window`, etc.) and its inverted counterpart, so `createBorderStyles()` returns a real
  bevel.
- **Tailwind v4 tokens:** custom colours and shadows live in `src/global.css`. Changeable
  tokens are CSS custom properties prefixed `--t-` and are mapped to `--color-*` in the
  `@theme` block.
- **Theme switching:** `src/TailwindTheme/ThemeProvider.tsx` renders its own scope element with
  `display: contents` and `data-theme`; it never writes `document.documentElement`, so a nested
  provider themes only its subtree, and a document-wide theme (plus first paint) is the
  consumer's `data-theme` on `<html>`. `useTheme()` returns `{ theme, setTheme }` with the
  resolved `Theme` object (literal colours), and `setTheme` takes a name or an object. Generated
  ids come from `React.useId` (`src/common/hooks/useId.ts`), so they look like `_r_0_` /
  `_R_0_` (React 19), not the old `:r0:` form.
- **`StyledButton`:** exported from `src/Button/Button.tsx` alongside `Button`; components such
  as `ColorInput`, `NumberInput` and `Select` still use it, so keep it exported.
- **Circular references:** do not use Tailwind theme variables (e.g. `--color-canvas`)
  inside the `@theme` block to define other variables; use the underlying `--t-*`
  properties instead.
- **Layering:** `styleReset` now sits in `@layer base` (R95-10), so its declarations no
  longer cancel the Frame bevel or the Button focus ring; components and utilities stay layered, so
  consumer utilities still win, and unlayered consumer CSS still wins over the reset.
