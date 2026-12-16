# R95-9 Published API inventory — decision record

Date 2026-12-13. Research task R95-9. This record pins the published API that the 1.0 port is
measured against — `react95@4.0.0`, the 4.x release the npm `latest` dist-tag resolves to — and
records, name by name, which of its exports the fork already supports, which it replaces and which
are still pending, with an owner for each. The pin matters because the fork's base commit is not a
published artifact: `871d533` is `6990645^` from 2023-04-09, while 4.0.0 shipped in 2022-11-13. Both
were inventoried and expose the same 110 names, so the pin is safe as a reference; the
implementation changes made between the release and the fork base (the Button focus outline, for
example) do not touch the export surface.
This record does not itself change source: the check and consumer fixture described in section 9
are added in this task's later commits.

## 1. Pinned reference

| Item | Value |
| --- | --- |
| Package and version | `react95`, exact `4.0.0` (npm dist-tag `latest` for 4.x) |
| Published | 2022-11-13T15:38:32.198Z |
| Tarball | `https://registry.npmjs.org/react95/-/react95-4.0.0.tgz` |
| Integrity | `sha512-C/2Ecws+ShHMJa3/ki6d3ufCukEYyZ+up45NJhX+uecFh5sXNdkEX8bPZ4pKTGl0mSTMkiCJTGOJB1Gmf1W3dA==` |
| Shasum | `9e953aa379573ceb528f95139451bbf7df6fabd7` |
| Unpacked | 405 files, 728,436 bytes |
| Fork base commit | `871d5335daebdda1469f66f81266523f4191a595` (2023-04-09; `6990645^`) |

**Method.** `npm pack react95@4.0.0` into a temporary directory outside the repository, then
installed it in a probe with `react@19.3.1`, `react-dom@19.3.1` and `styled-components@5.3.11`.
Runtime names were read from the ESM namespace and from `createRequire` CJS. Declarations were
resolved from `dist/index.d.ts` with TypeScript 5 `createProgram` + `getExportsOfModule`, with
aliases resolved. The source surface was parsed from `git show 871d533:src/index.ts`, following
`export *` through the tree.

**Result.** The published runtime values, the published declarations and the `871d533` source expose
exactly the same 110 names: 58 values and 52 types. No name drift. The interop artifacts `default`,
`__esModule` and `module.exports` appear in the published ESM namespace and are excluded from the
inventory — they are bundler plumbing, not API.

Of the 58 values, 51 are component values, 5 are `Styled*` values, and the remainder are
`styleReset` and `createScrollbars`. Of the 52 types, 50 are `*Props` types, plus
`SliderOnChangeHandler` and `TreeLeaf`; `Toolbar` has no props type.

**Visual reference.** The 4.0.0 tarball is the visual reference. It ships no CSS file —
styled-components injects each component's CSS at runtime. R95-8 consumes this exact tarball and
owns the comparison method; R95-9 pins the artifact.

## 2. Reconciliation with 871d533 and the fork today

The fork at `master` (`830a828`) is a partial port: it exports what has been rebuilt so far, typed
against the same component contracts.

| Measure | Reference 4.0.0 | Fork at `830a828` |
| --- | --- | --- |
| Runtime values | 58 | 7 |
| Declared types | 52 | 13 |
| Root names | 110 | 20 |
| Reference names supported | — | 6 |
| Reference names replaced | — | 4 |
| Reference names pending | — | 100 |
| Fork-only names | 0 | 14 |

Fork values: `Button`, `Frame`, `StyledButton`, `ThemeProvider`, `useTheme`, `frameVariants`,
`styleReset`. Fork types: `BorderStyles`, `ButtonProps`, `Color`, `CommonStyledProps`,
`CommonThemeProps`, `DimensionValue`, `Direction`, `FrameProps`, `HTMLDataAttributes`,
`Orientation`, `Sizes`, `Theme`, `WindowsTheme`.

Partition of the 110 reference names:

| State | Count | Names |
| --- | --- | --- |
| Supported now | 6 | `Button`, `ButtonProps`, `Frame`, `FrameProps`, `StyledButton`, `styleReset` |
| Replacements | 4 | `StyledScrollView`, `StyledColorInput`, `StyledMenuListItem`, `StyledListItem` |
| Pending | 100 | every other reference name, by owner in section 3 |

The two arithmetic identities this record rests on:

- 20 supported root names = 6 reference names + 14 fork additions.
- 110 reference names = 6 supported reference names + 4 replacements + 100 pending.

## 3. Pending ports by owner

The 100 pending reference names are split so that each port task owns its component's values and
types together. A port moves its names from pending to supported in its own commit (section 9).

Pending values (50):

| Owner | Values |
| --- | --- |
| R95-11 | `Anchor`, `Avatar`, `Handle`, `Hourglass`, `Monitor`, `Separator` |
| R95-12 | `AppBar`, `Toolbar` |
| R95-13 | `MenuList`, `MenuListItem` |
| R95-14 | `ScrollView`, `Table`, `TableBody`, `TableDataCell`, `TableHead`, `TableHeadCell`, `TableRow` |
| R95-15 | `TextInput`, `GroupBox` |
| R95-16 | `Radio`, `Checkbox` |
| R95-17 | `Select`, `SelectNative` |
| R95-18 | `Slider` |
| R95-19 | `NumberInput`, `ColorInput` |
| R95-20 | `Window`, `WindowHeader`, `WindowContent` |
| R95-21 | `Tabs`, `Tab`, `TabBody` |
| R95-22 | `Tooltip` |
| R95-23 | `ProgressBar`, `Counter` |
| R95-24 | `TreeView` |
| R95-25 | `DatePicker__UNSTABLE` |
| R95-26 | `Bar`, `Cutout`, `Desktop`, `Divider`, `Fieldset`, `List`, `ListItem`, `NumberField`, `Panel`, `Progress`, `TextField`, `Tree`, `createScrollbars` |

Pending types (50):

| Owner | Types |
| --- | --- |
| R95-11 | `AnchorProps`, `AvatarProps`, `HandleProps`, `HourglassProps`, `MonitorProps`, `SeparatorProps` |
| R95-12 | `AppBarProps` |
| R95-13 | `MenuListProps`, `MenuListItemProps` |
| R95-14 | `ScrollViewProps`, `TableProps`, `TableBodyProps`, `TableDataCellProps`, `TableHeadProps`, `TableHeadCellProps`, `TableRowProps` |
| R95-15 | `TextInputProps`, `GroupBoxProps` |
| R95-16 | `RadioProps`, `CheckboxProps` |
| R95-17 | `SelectProps`, `SelectNativeProps` |
| R95-18 | `SliderProps`, `SliderOnChangeHandler` |
| R95-19 | `NumberInputProps`, `ColorInputProps` |
| R95-20 | `WindowProps`, `WindowHeaderProps`, `WindowContentProps` |
| R95-21 | `TabsProps`, `TabProps`, `TabBodyProps` |
| R95-22 | `TooltipProps` |
| R95-23 | `ProgressBarProps`, `CounterProps` |
| R95-24 | `TreeViewProps`, `TreeLeaf` |
| R95-25 | `DatePickerProps` |
| R95-26 | `BarProps`, `CutoutProps`, `DesktopProps`, `DividerProps`, `FieldsetProps`, `ListProps`, `ListItemProps`, `NumberFieldProps`, `PanelProps`, `ProgressProps`, `TextFieldProps`, `TreeProps` |

R95-26 carries the compatibility and alias work: it owns 25 of the 100 pending names (13 values,
12 types) plus the replacement decisions.

**Update (R95-20, 2026-12-13).** The tables above are the inventory as first recorded. R95-20
moved its six names — `Window`, `WindowHeader`, `WindowContent`, `WindowProps`,
`WindowHeaderProps`, `WindowContentProps` — from pending to supported in `056c170`, so
`npm run check:api` now reports `Supported: 10 values, 17 types` and `Pending: 94 names
(47 values, 47 types)`. The two pending tables keep their historical counts.

**Update (R95-15, 2026-12-13).** R95-15 moved its four names — `GroupBox`, `TextInput`,
`GroupBoxProps`, `TextInputProps` — from pending to supported in `433b597`, so `npm run check:api`
now reports `Supported: 12 values, 19 types` and `Pending: 90 names (45 values, 45 types)`. The
tables above keep their historical counts.

**Update (R95-16, 2026-12-13).** R95-16 moved its four names — `Radio`, `Checkbox`, `RadioProps`,
`CheckboxProps` — from pending to supported in `d68fd85`, so `npm run check:api` now reports
`Supported: 14 values, 21 types` and `Pending: 86 names (43 values, 43 types)`. The tables above
keep their historical counts.

**Update (R95-13, 2026-12-13).** R95-13 moved its four names — `MenuList`, `MenuListItem`,
`MenuListProps`, `MenuListItemProps` — from pending to supported in `b855cc1`, so
`npm run check:api` now reports `Supported: 16 values, 23 types` and
`Pending: 82 names (41 values, 41 types)`. `StyledMenuListItem` stays an absent replacement with
`MenuListItem` as its 1.0 replacement (section 4), and the historical tables keep their counts.

**Update (R95-17, 2026-12-13).** R95-17 moved its four names — `Select`, `SelectNative`,
`SelectProps`, `SelectNativeProps` — from pending to supported in `d25548f`, so `npm run check:api`
now reports `Supported: 18 values, 25 types` and `Pending: 78 names (39 values, 39 types)`. The
tables above keep their historical counts.

**Update (R95-21, 2026-12-13).** R95-21 moved its six names — `Tabs`, `Tab`, `TabBody`,
`TabsProps`, `TabProps`, `TabBodyProps` — from pending to supported in `f40ae53`, so
`npm run check:api` now reports `Supported: 21 values, 28 types` and
`Pending: 72 names (36 values, 36 types)`. The tables above keep their historical counts.

**Update (R95-18, 2026-12-14).** R95-18 moved its three names — `Slider`,
`SliderOnChangeHandler` and `SliderProps` — from pending to supported in `a39c0bc`, so
`npm run check:api` now reports `Supported: 23 values, 31 types` and
`Pending: 67 names (34 values, 33 types)`. The tables above keep their historical counts.

**Update (R95-12, 2026-12-14).** R95-12 moved `AppBar`, `Toolbar` and `AppBarProps` from
pending to supported in `bbed8b9` and added the fork-only `ToolbarProps` to supported and
additions, superseding open note 10. `npm run check:api` now reports Supported 26 values/35
types and Pending 61 names (31 values/30 types). The historical pending tables keep their
counts.

**Update (R95-14, 2026-12-14).** R95-14 moved its fourteen names — the seven values `ScrollView`,
`Table`, `TableBody`, `TableDataCell`, `TableHead`, `TableHeadCell`, `TableRow` and the seven
types `ScrollViewProps`, `TableProps`, `TableBodyProps`, `TableDataCellProps`, `TableHeadProps`,
`TableHeadCellProps`, `TableRowProps` — from pending to supported in `6a827c2`, so
`npm run check:api` now reports `Supported: 31 values, 40 types` and
`Pending: 50 names (26 values, 24 types)`. `StyledScrollView` stays an absent replacement with
`ScrollView` as its 1.0 replacement (section 4), and the tables above keep their historical
counts.

**Update (R95-25, 2026-12-16).** R95-25 moved `DatePicker__UNSTABLE` and `DatePickerProps` from
pending to supported in `c030f1d`, so `npm run check:api` now reports
`Supported: 55 values, 62 types` and `Pending: 6 names (3 values, 3 types)` (R95-23 2/2,
R95-26 1/1). No stable `DatePicker` alias was added; R95-25 keeps the `__UNSTABLE` name and
leaves graduation as a separate decision. The historical tables keep their counts.

**Update (R95-23, 2026-12-16).** R95-23 moved the last six names — `Counter`, `ProgressBar`,
`Progress`, `CounterProps`, `ProgressBarProps` and `ProgressProps` — from pending to supported in
`408def1`, so `npm run check:api` now reports `Supported: 58 values, 65 types` and
`Pending: 0 names (0 values, 0 types)`. `Progress` and `ProgressProps` are deprecated aliases
exported from `src/ProgressBar/index.ts`, not a legacy file (`src/legacy/Progress.tsx` was
deleted); the historical tables keep their counts.

## 4. Replacements and the Styled* compatibility contract

None of the four replacements is part of 1.0. Each has a component-level replacement that preserves
styling through `className`, not through styled-components composition.

| Name | Owner | 1.0 replacement | Note |
| --- | --- | --- | --- |
| `StyledScrollView` | R95-14 | `ScrollView` with `className` | For a non-scrolling inset box the exact replacement is the `createInsetSurface()` helper in `src/common/index.ts`, currently not root-exported; the built CSS exposes `.inset-surface`/`.inset-surface-shadow` for consumers styling their own wrapper |
| `StyledColorInput` | R95-19 | `ColorInput` | Forwards `className`/`style`/other input props to the native `input[type=color]`, so that is what gets styled |
| `StyledMenuListItem` | R95-13 | `MenuListItem` with `className` | `disabled` prop drives disabled styling |
| `StyledListItem` | R95-26 | `ListItem`/`MenuListItem` with `className` | Legacy alias; no 1.0 replacement as a name |

`scripts/api-surface.json` records each of these four with an explicit `state`; all four are
`state: "absent"` today. The field exists so that a future compatibility alias can be recorded as
`"shim"` and reported instead of failing. The check fails when a name recorded as absent is exported.

**`StyledButton`.** R95-26 keeps `StyledButton` and defines it as a supported plain alias,
`const StyledButton = Button`, marked deprecated. It is not a styled-component: `.extend`, `.attrs`,
`.withComponent`, theme interpolation and styled-components class identity do not exist on it.
Composition goes through `className`, merged last through `cn`. `styled(StyledButton)` may
mechanically pass a class, but that path is unsupported and unverified. A name alone does not
preserve styled-components composition, which is why the other four are dropped rather than aliased.

## 5. Intended changes (breaking)

1. Runtime CSS-in-JS is removed; one CSS file is required.
2. The theme contract moves from JS theme objects plus the styled-components `ThemeProvider` to CSS
   custom properties plus `data-theme` and the fork's `ThemeProvider`/`useTheme`.
3. The `Styled*` contract in section 4.
4. `createScrollbars(variant?)` becomes a class-name helper returning `cn('custom-scrollbar', ...)`.
   The current signature narrows to `'default' | 'flat'`, while the reference accepted any string
   and treated anything except `'flat'` as default. The implementation exists in
   `src/common/index.ts` but is not root-exported; R95-26 owns the export and the signature decision.
5. Entry points: `main` is `dist/index.cjs` (the reference used `.js`), `module` is `.mjs`, types are
   `.d.ts`. No per-component, `dist/themes/*` or `dist/fonts/*` deep imports. There is no `exports`
   map yet; R95-30 adds one.
6. React and React DOM floor is `>= 19.0.0` (the reference had `>= 16.8.0`).
7. `CommonStyledProps` gains `className` and `style`; `as` is `React.ElementType` (the reference only
   had `as?: string | ComponentType`).
8. Legacy aliases stay for 1.0, owned by R95-26. Mapping: `Bar`→`Handle`, `Cutout`→`ScrollView`,
   `Desktop`→`Monitor`, `Divider`→`Separator`, `Fieldset`→`GroupBox`, `List`→`MenuList`,
   `ListItem`→`MenuListItem`, `NumberField`→`NumberInput`, `Panel`→`Frame`, `Progress`→`ProgressBar`,
   `TextField`→`TextInput`, `Tree`→`TreeView`. `StyledListItem` has no 1.0 replacement as a name.
9. `DatePicker__UNSTABLE` keeps its name; R95-25 fixes invalid accepted dates.
10. `Toolbar` still has no `ToolbarProps` type, and none is added.

## 6. Additions

Fourteen root names have no counterpart in 4.0.0. They are fixes for things the reference exposed
through styled-components or through deep imports, not new component API.

| Name | Kind | Purpose |
| --- | --- | --- |
| `ThemeProvider` | value | Replaces the styled-components provider; writes `data-theme` |
| `useTheme` | value | Replaces theme access through styled-components; returns `{ theme, setTheme }` |
| `frameVariants` | value | Exported CVA variant map for `Frame`, so frame classes compose without styled-components |
| `BorderStyles` | type | Bevel/border class name union |
| `Color` | type | Colour string alias |
| `CommonStyledProps` | type | Shared `as`/`className`/`style` contract |
| `CommonThemeProps` | type | Shared `data-testid`/`$disabled`/`shadow` props |
| `DimensionValue` | type | Size and spacing value |
| `Direction` | type | Arrow/scroll direction union |
| `HTMLDataAttributes` | type | `data-*` attribute record |
| `Orientation` | type | `horizontal`/`vertical` |
| `Sizes` | type | `sm`/`md`/`lg` |
| `Theme` | type | The 31-field theme object, root-exported |
| `WindowsTheme` | type | Windows colour-scheme mapping, root-exported |

Additions are checked as supported from day one: removing one fails CI, exactly as removing a
ported reference name does.

## 7. CSS and theme entry points

> Superseded for the theme contract by `tasks/decisions/R95-6-theme-repair.md`: the rows below
> record what this inventory measured before that repair.

| Concern | Reference 4.0.0 | Fork |
| --- | --- | --- |
| CSS | No CSS file ships. `styleReset` is a string for `createGlobalStyle`; styled-components injects every component's CSS at runtime | One stylesheet, `react95-tailwind/dist/index.css`, a documented deep import already in the README |
| Stylesheet contents | — | Tailwind utilities used by components, the `@theme` token bridge, `[data-theme=...]` blocks, bevels, component classes, and both fonts inlined as data URIs |
| Types for the stylesheet | — | `dist/global.css.d.ts` only lets the internal `import './global.css'` resolve in declarations; it is not a consumer entry point |
| Theme selection | styled-components `<ThemeProvider theme={original}>` with a JS theme object | `<ThemeProvider theme="original">` writes `data-theme` on `document.documentElement` in an effect; `useTheme()` returns `{ theme, setTheme }` |
| SSR | Theme object passed at render | The effect does not run during SSR, so the consumer must set `data-theme` on `<html>` for first paint; R95-6 owns the SSR and theme repair |
| Theme list and type | `react95/dist/themes` default map (59 themes) and `Theme`/`WindowsTheme`/`Color` in `react95/dist/themes/types`; none of these types is exported from the package root | `themes` map and `ThemeName` in `src/TailwindTheme/tokens.ts`; not root-exported today (R95-6/R95-26) |
| Theme data | 59 themes, JS objects per deep import | `src/TailwindTheme/tokens.ts` has 60 names; `tokens.css` has 60 `[data-theme=...]` blocks |
| Per-theme JS objects | `react95/dist/themes/<name>` | None |
| Fonts | Deep imports `react95/dist/fonts/ms_sans_serif.woff2` and `ms_sans_serif_bold.woff2`, also `.woff` | Inlined as data URIs in `dist/index.css`; no font subpath |
| Global reset | `styleReset` alone, applied with `createGlobalStyle` | `styleReset` is the same string and still exported; `dist/index.css` does not apply the full reset, it only adds `box-sizing`, fonts and body font, so consumers who relied on the reset still add `styleReset` to their own global CSS |
| Package `exports` | Not present; deep paths work | No `exports` map yet, so `react95-tailwind/dist/index.css` resolves; `files` ships only `/dist` |

**Theme count finding.** `src/TailwindTheme/tokens.ts` declares 60 names and `tokens.css` has the
same 60 `[data-theme=...]` blocks. All 59 reference theme names are present; the fork adds
`monochrome`, which is empty and is therefore dropped from the built CSS — the built
`dist/index.css` has 59 blocks. R95-6 owns populating `monochrome`. `Theme` in the fork has the same
31 fields as the reference, including `name`.

## 8. Exclusions

| Task | Surface | Why it is outside the inventory |
| --- | --- | --- |
| R95-30 | `react95-tailwind/utils/window-drag` hooks subpath | Optional |
| R95-31 | Popup `Menu` | Optional |

Neither appears in the manifest's reference sets nor in the pending list, so neither can drift into
a false "covered" state.

## 9. How CI enforces it

Added in this task, in the commits after this file:

- `scripts/api-surface.json` holds the machine-readable sets: the 110 reference names, supported
  values and types, additions, pending grouped by owner, replacements with an explicit `state`
  (all four `absent` today), and the two exclusions.
- `scripts/check-api.mjs` runs as `npm run check:api`, placed in CI after `Build library` and before
  `Verify package artifacts`. It imports `dist/index.mjs`, requires `dist/index.cjs`, and resolves
  `dist/index.d.ts` with the TypeScript checker.

The check fails when:

- a supported value is missing from ESM, CJS or the declarations, or a supported type is missing
  from the declarations;
- the ESM and CJS value sets differ;
- a pending name is exported — the port must move the name to supported in the same change;
- any current export is unclassified, or any reference name is unclassified;
- a replacement marked absent is exported.

It also reports the pending names grouped by owner, and reports `StyledButton` as a compatibility
shim. A built-in self-test removes a supported name from the observed runtime and asserts that the
check fails; the real build must pass before the self-test runs.

**How a port updates it.** Each port edits the manifest in its own commit, moving its names from
pending to supported. No separate bookkeeping: the manifest is the single source for both the check
and the pending list in section 3. R95-26 ends the sequence with zero pending names and full
coverage.

**Consumer fixture.** The extended `check:consumer` fixture, added in the same task, packs the
library, installs it into a clean React 19 fixture, and tests ESM, CJS, TypeScript, the CSS entry
with theme tokens, SSR of the renderable supported exports, `useTheme`, `styleReset`,
`frameVariants` and the exported types.

## 10. Open decisions

| # | Question | Recommendation | Owner |
| --- | --- | --- | --- |
| 1 | Export `createInsetSurface()` as the stated replacement for `StyledScrollView` non-scrolling insets? | Yes. Without it the documented replacement is a class name plus hand-written CSS | R95-26 |
| 2 | Root-export `themes` and `ThemeName`, or only `ThemeName`? | Export `ThemeName` only; the CSS carries the theme data, so a JS theme map has no consumer use | R95-6, R95-26 |
| 3 | Should `createScrollbars` accept `string` again, or stay `'default' \| 'flat'`? | Widen to `string` for source compatibility and treat unknown values as default | R95-26 |

## Evidence

- The reference was read with the temp-pack method: `npm pack react95@4.0.0` into a temporary
  directory outside the repository, installed next to `react@19.3.1`, `react-dom@19.3.1` and
  `styled-components@5.3.11`; runtime names from the ESM namespace and `createRequire` CJS,
  declarations through TypeScript 5 `createProgram` + `getExportsOfModule` with aliases resolved,
  source through `git show 871d533:src/index.ts` following `export *`.
- Counts: 110 reference names = 58 values + 52 types; 51 component values, 5 `Styled*` values,
  `styleReset` and `createScrollbars`; 50 `*Props` types plus `SliderOnChangeHandler` and `TreeLeaf`.
- Counts: fork at `830a828` = 20 names = 7 values + 13 types = 6 supported reference names + 14
  additions; 4 replacements; 100 pending.
- Counts: 59 reference themes, 60 fork theme names in `tokens.ts`, 60 `[data-theme=...]` blocks in
  `tokens.css`, 59 blocks in the built `dist/index.css`.
- Nothing was added to the repository by this record: no source code, no dependency, no
  `package.json` change.
