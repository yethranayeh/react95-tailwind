# R95-26 Public API surface and legacy aliases — decision record

Date 2026-12-15. Task R95-26, on branch `r95-26-api-surface`, based on `edacf22`
(the `origin/master` merge of R95-14). This record covers the API surface this task
completed: the package-root barrel, the ten root-reachable legacy shims and their props
types, the two shims that stay blocked, the `Styled*` contract, the class-helper exports,
the `onNodeToggle` callback decision, the compiler-scope and migration-check changes, the
Storybook discovery changes, what the final verification run measures, and what stays open.
The contract it completes is `tasks/decisions/R95-9-api-inventory.md`, sections 4, 5, 9
and 10.

Commits, in order, on top of `edacf22`:

| Commit | Subject |
| --- | --- |
| `4c5dfe0` | feat(api): export the ported legacy shims from the package root |
| `8a9f4f2` | feat(api): export the class helpers and deprecate StyledButton |
| `2fab6e3` | feat(storybook): restore the cross-component Button stories and discover the ported ones |
| `6cf3934` | chore(api): drop the unused createWellBorderStyles helper |

## 1. The barrel contract

`src/index.ts` is the package root. It exports `styleReset`, `createScrollbars` and
`createInsetSurface`, the `ThemeProvider` module (`ThemeProvider`, `useTheme`), the
`ThemeName` type, the shared types from `src/types.ts`, the 23 ported family barrels
(`Frame`, `AppBar`, `Button`, `GroupBox`, `TextInput`, `Window`, `Radio`, `Checkbox`,
`MenuList`, `Select`, `Slider`, `Tabs`, `Tooltip`, `Toolbar`, `TreeView`, `Monitor`,
`Hourglass`, `Anchor`, `Separator`, `Handle`, `Avatar`, `ScrollView`, `Table`) and, in
`4c5dfe0`, `export * from './legacy'`, which is `src/legacy/index.ts`.

The root-reachable legacy surface is **ten values and their ten props types**:

| Legacy value | Props type | Target |
| --- | --- | --- |
| `Bar` | `BarProps` | `Handle` / `HandleProps` |
| `Cutout` | `CutoutProps` | `ScrollView` / `ScrollViewProps` |
| `Desktop` | `DesktopProps` | `Monitor` / `MonitorProps` |
| `Divider` | `DividerProps` | `Separator` / `SeparatorProps` |
| `Fieldset` | `FieldsetProps` | `GroupBox` / `GroupBoxProps` |
| `List` | `ListProps` | `MenuList` / `MenuListProps` |
| `ListItem` | `ListItemProps` | `MenuListItem` / `MenuListItemProps` |
| `Panel` | `PanelProps` | `Frame` / `FrameProps` |
| `TextField` | `TextFieldProps` | `TextInput` / `TextInputProps` |
| `Tree` | `TreeProps<T>` | `TreeView` / `TreeViewProps<T>` |

**What is not root-reachable, and why.** `NumberField`/`NumberFieldProps` and
`Progress`/`ProgressProps` stay out of the barrel and out of the compiler. Their targets
`NumberInput` (R95-19) and `ProgressBar` (R95-23) are unported, still import
`styled-components`, and styled-components is not a dependency of this package. Keeping
those two shims in the barrel would either fail the build or pull an unported module into
the compiled surface. `src/legacy/NumberField.tsx` and `src/legacy/Progress.tsx` remain on
disk, and are named in `tsconfig.json`'s `exclude` list and in
`scripts/check-migration.mjs`'s `BLOCKED_LEGACY` set. **Those two exclusions are the only
exclusions this task adds.** R95-19 removes the `NumberField` exclusion when `NumberInput`
is ported; R95-23 removes the `Progress` exclusion when `ProgressBar` is ported.

**`Tree` and declaration emit.** `src/legacy/Tree.tsx` spells
`export const Tree: typeof TreeView = TreeView` because declaration emit crashed on the
unannotated alias of the generic `TreeView`. The emitted `dist/legacy/Tree.d.ts` keeps
`export declare const Tree: typeof TreeView;`, so the generic is preserved, and the
`@deprecated` JSDoc reaches the declarations (as it does on the other legacy shims).

**`StyledListItem` removed.** `4c5dfe0` removes `StyledListItem` from
`src/legacy/ListItem.tsx`: it re-exported a `StyledMenuListItem` that `MenuList` never
exported, so the file did not compile, and R95-9 section 4 records the name as absent with
no 1.0 replacement. `src/legacy` now holds **12 legacy shim files** (plus the new
`index.ts` barrel, 13 files on disk) exporting **12 value names** and their 12 props types;
ten of the twelve values are root-reachable, the two blocked shims wait for R95-19 and
R95-23.

`npm run check:api` reports `Supported: 51 values, 58 types`, `Additions: 17 names
(4 values, 13 types)`, `Replacements: 4 absent` and `Pending: 14 names (7 values, 7 types)`.
All 110 reference names are still fully classified. `scripts/check-consumer.mjs` now
asserts each legacy alias is the same value as its target in both ESM and CJS
(`PASS legacy aliases match their targets in ESM and CJS`).

## 2. Verified legacy mapping

The mapping is read from `src/legacy`, which is authoritative. The table in
`tasks/phase-4-build/11-legacy-migration.md` is **wrong**: it maps `Bar` → `AppBar`,
`Cutout` → `Frame variant="field"` and `Desktop` → a bare `div` with
`bg-desktop-background`, while the code maps `Bar` → `Handle`, `Cutout` → `ScrollView`
and `Desktop` → `Monitor`. That phase file is deliberately left untouched because
historical phase bodies stay as written; this record and `tasks/overview.md` carry the
correct mapping.

| Legacy file | Exports | Target | Root-reachable |
| --- | --- | --- | --- |
| `Bar.tsx` | `Bar`, `BarProps` | `Handle`, `HandleProps` | Yes |
| `Cutout.tsx` | `Cutout`, `CutoutProps` | `ScrollView`, `ScrollViewProps` | Yes |
| `Desktop.tsx` | `Desktop`, `DesktopProps` | `Monitor`, `MonitorProps` | Yes |
| `Divider.tsx` | `Divider`, `DividerProps` | `Separator`, `SeparatorProps` | Yes |
| `Fieldset.tsx` | `Fieldset`, `FieldsetProps` | `GroupBox`, `GroupBoxProps` | Yes |
| `List.tsx` | `List`, `ListProps` | `MenuList`, `MenuListProps` | Yes |
| `ListItem.tsx` | `ListItem`, `ListItemProps` | `MenuListItem`, `MenuListItemProps` | Yes |
| `NumberField.tsx` | `NumberField`, `NumberFieldProps` | `NumberInput`, `NumberInputProps` | No — waits on R95-19 |
| `Panel.tsx` | `Panel`, `PanelProps` | `Frame`, `FrameProps` | Yes |
| `Progress.tsx` | `Progress`, `ProgressProps` | `ProgressBar`, `ProgressBarProps` | No — waits on R95-23 |
| `TextField.tsx` | `TextField`, `TextFieldProps` | `TextInput`, `TextInputProps` | Yes |
| `Tree.tsx` | `Tree`, `TreeProps<T>` | `TreeView`, `TreeViewProps<T>` | Yes |

The shims are plain aliases carrying `@deprecated` JSDoc that names the target. No
runtime warning is added (section 3).

## 3. The Styled* contract

- **`StyledButton` stays a supported plain alias of `Button`.** In `8a9f4f2` it gains a
  `@deprecated` JSDoc that states it is not a styled-component: `.extend`, `.attrs` and
  `.withComponent` do not exist; composition is `className`, merged last through `cn`.
  `scripts/api-surface.json` records it under `compatibility` with the note "plain alias of
  Button; not a styled-component; className is the supported composition path", and
  `check:api` prints that note.
- **No runtime warning was added, deliberately.** A console warning in a component library
  costs every consumer on every use; the published `@deprecated` JSDoc is what editors show
  and what the generated declarations carry.
- **The four absent replacements stay absent.** `StyledScrollView`, `StyledColorInput`,
  `StyledMenuListItem` and `StyledListItem` are all `state: "absent"` in
  `scripts/api-surface.json`. `StyledListItem` is the one this task removes from the
  legacy source; its 1.0 path is `ListItem`/`MenuListItem` with `className`, and there is
  no replacement as a name. `check:api` fails if any absent replacement becomes exported.

## 4. The class helpers

- **`createScrollbars` is root-exported** from `src/index.ts` with the signature
  `variant: string = 'default'`. Anything other than `'flat'` produces the default
  `custom-scrollbar`; `'flat'` adds `custom-scrollbar-flat`. This widens the previous
  `'default' | 'flat'` union back to the reference's behaviour, matching `react95@4.0.0`,
  and settles R95-9 section 10 question 3. `check:consumer` asserts no argument, `'flat'`
  and an unknown `'fancy'` variant return the right class.
- **`createInsetSurface` is root-exported** as the documented `StyledScrollView`
  replacement for non-scrolling inset boxes, settling R95-9 section 10 question 1. It is
  `createInsetSurface({ shadow = true })` returning `inset-surface`, plus
  `inset-surface-shadow` when `shadow` is true. Both helpers were internal before
  `8a9f4f2`.
- **`createWellBorderStyles` is deleted** in `6cf3934`. It had no call sites in `src`,
  `scripts` or `test`, was never root-exported, and R95-4's `createBorderStyles` replaced
  it. `tasks/overview.md` lost its row in the same commit.

## 5. `onNodeToggle`

R95-24 widened `onNodeToggle` to
`(event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>, expandedIds: T[]) => void`
because `ArrowRight`/`ArrowLeft` expand and collapse without a click. R95-24 section 9 left
the 1.0 compatibility call to R95-26. **This task keeps the union.** `8a9f4f2` adds a
JSDoc in `src/TreeView/TreeView.tsx` explaining why: arrow keys pass a keyboard event,
while Enter/Space activate through the item's own click and pass a mouse event, which is
why `onNodeSelect` stays mouse-only. Narrowing `onNodeToggle` back would hide the keyboard
path or force a synthetic mouse event; the union is the documented contract for 1.0.

## 6. Compiler scope and migration checks

- **`src/legacy` entered the compiler program.** `tsconfig.json` no longer excludes all
  of `src/legacy`; only the two blocked shims (`NumberField.tsx`, `Progress.tsx`) stay
  excluded. The four stale excludes `src/Anchor`, `src/AppBar`, `src/Avatar` and
  `src/Toolbar` were removed. `npm run typescript` now type-checks **96 `src` files**,
  up from 85.
- **`scripts/check-migration.mjs` now requires legacy implementation files to be in
  scope.** Legacy files were previously in the "pending" bucket that had to be outside
  the compiler program. Now every legacy implementation file except `BLOCKED_LEGACY` must
  appear in `tsc --listFilesOnly`, while pending families must still stay out; a missing
  legacy file or an included pending file fails the check. `BLOCKED_LEGACY` names
  `src/legacy/NumberField.tsx` and `src/legacy/Progress.tsx`; R95-19 and R95-23 remove
  those entries with their targets.
- The check ends at `Progress: 23/28 families migrated`, `Stories (reported separately):
  29 files, 5 mention styled-components`, `Specs (reported separately): 39 files, 0 mention
  styled-components`, `Compiler scope: in sync (96 src files covered)` and
  `Leakage check PASSED.` The remaining five pending families are `ColorInput`, `Counter`,
  `DatePicker`, `NumberInput` and `ProgressBar`.

## 7. Stories

- **The cross-component Button stories are restored.** `2fab6e3` moves `Flat` and `Thin`
  back into `src/Button/Button.stories.tsx` from the deleted
  `Button.unported.stories.tsx`. They import the fork's own `MenuList`/`MenuListItem`,
  `ScrollView`, `Separator`, `Toolbar` and `Window` family. Titles, story names and markup
  are unchanged.
- **`.storybook/main.ts` discovers all 23 ported story files** (it listed 12). The eleven
  added entries are `Checkbox`, `GroupBox`, `MenuList`, `Radio`, `Select`, `Slider`,
  `Tabs`, `TextInput`, `Tooltip`, `TreeView` and `Window`. The five pending-family stories
  (`ColorInput`, `Counter`, `DatePicker`, `NumberInput`, `ProgressBar`) stay out, and
  `Select.stories.data.ts` is data, not a discovery entry.
- `npm run build-storybook` succeeds and `storybook-static/index.json` holds **39 story
  entries** (14 before). `src` holds **28** `*.stories.tsx` files plus the data file (29
  story files), of which 5 mention styled-components (the pending-family stories).

## 8. Verification

Every command below exited 0 on the final tree `6cf3934` on branch
`r95-26-api-surface`. The figures were read from the final chain's logs and the tree; this
record, the overview correction and the NOTES edit add documents only and change no
source.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean, exit 0 (`oxlint src`) |
| `npm run typescript` | clean, exit 0 |
| `npm test` | 36 files, 555 tests, all passed |
| `npm run build` | `dist/index.mjs` 204.95 kB (gzip 52.04), `dist/index.cjs` 167.70 kB (gzip 47.56), `dist/index.css` 123.96 kB (gzip 31.36); **95** `.d.ts` files under `dist` (84 before this task) |
| `npm run check:api` | `Supported: 51 values, 58 types`, `Additions: 17 names (4 values, 13 types)`, `Replacements: 4 absent`, `Pending: 14 names (7 values, 7 types)` (R95-19 2/2, R95-23 2/2, R95-25 1/1, R95-26 2/2 — NumberField and Progress with their props types), `PASS`, `PASS self-test: removing a supported name fails the check` |
| `npm run check:package` | PASS, `Consumer types: OK` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run check:consumer` | 47 PASS lines, including `PASS legacy aliases match their targets in ESM and CJS` and `PASS helpers styleReset, frameVariants, createScrollbars and createInsetSurface`; `Consumer smoke test PASSED` |
| `npm run check:migration` | `Progress: 23/28 families migrated`; `Stories (reported separately): 29 files, 5 mention styled-components`; `Specs (reported separately): 39 files, 0 mention styled-components`; `Compiler scope: in sync (96 src files covered)`; `Leakage check PASSED.` |
| `npm run check:visual` | `VISUAL: 148 cases, 14 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19`; computed 0 across 0 cases, DOM 195 paths across 47 cases, 17 a11y cases, 2 of 148 pixel cases; `unexpected: 0`; `resolved: 0`; `known differences: 50 cases recorded (R95-11: 3, R95-12: 4, R95-13: 9, R95-14: 3, R95-16: 3, R95-17: 6, R95-18: 2, R95-21: 6, R95-22: 5, R95-24: 9)`; `within floor: 0`; `VISUAL: PASS` |
| `npm run check:visual:self-test` | `SELF-TEST: 18 PASS, 0 FAIL` |
| `npm run build-storybook` | success; `storybook-static/index.json` holds 39 story entries (14 before), from 23 discovered story files |

No exception entry changed: a barrel-only change moves no DOM, so the visual counts and
the 50 recorded exceptions are untouched. `test/visual/README.md` needed no change.

The task's source and script diff before this record is **15 files, +291/−207**
(`git diff --stat edacf22..6cf3934`): the root barrel and legacy barrel, `ListItem.tsx`
and `Tree.tsx`, `Button.tsx` and `TreeView.tsx` JSDoc, `common/index.ts`, the Button
stories and `.storybook/main.ts`, the API manifest and consumer fixture, `check-migration.mjs`,
`tsconfig.json`, and the `createWellBorderStyles` row in `tasks/overview.md`. This record,
the overview corrections and the NOTES edit add to that number.

## 9. Open and follow-ups

- **14 names are still pending, with owners:** R95-19 owns `ColorInput`, `NumberInput`,
  `ColorInputProps`, `NumberInputProps`; R95-23 owns `Counter`, `ProgressBar`,
  `CounterProps`, `ProgressBarProps`; R95-25 owns `DatePicker__UNSTABLE` and
  `DatePickerProps`; R95-26 owns the two blocked shims `NumberField`, `Progress`,
  `NumberFieldProps` and `ProgressProps`, which clear when R95-19 and R95-23 land.
  `check:api` ends at 14 pending names, not 0, and `check:migration` at 23/28 families.
  The "0 pending / 28-28" closing step belongs to the run after those three tasks merge.
- **Runtime warnings for the legacy aliases and `StyledButton` are deliberately absent.**
  Deprecation is carried by the published `@deprecated` JSDoc, not by console output.
- **Nothing was pushed.** The branch is committed only; rebasing it onto the lead's branch
  is the lead's job.
- **`test/visual/README.md` needed no change.** The counts and the 50 recorded exceptions
  are untouched because the barrel change moves no DOM.
