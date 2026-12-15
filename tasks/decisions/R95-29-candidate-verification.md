# R95-29 Verify the 1.0 candidate and dry-run release — decision record

Date 2026-12-15. Task R95-29, on branch `r95-29-verify`, based on `8726d9f`
(the merge of `r95-27-docs` into `master`). This record verifies the published subset of
the 1.0 candidate, dry-runs the release artifact, checks the README and migration guide
claims against the tree, and records the blockers. The candidate is **pre-1.0**: 23 of
28 families are ported and 5 are pending, 14 API names are pending (7 values, 7 types),
and 6 implementation files still import styled-components. The 1.0 gate is therefore not
met; this task verifies the subset that is published and records what remains.

Commits on top of `8726d9f`:

| Commit | Subject |
| --- | --- |
| `415757f` | test(consumer): verify the documented theming and CSS surface |
| `d2dcba4` | docs(readme): state the measured tarball size |

This record commit follows them. The owner-approved release-hygiene follow-up is
`8a70452` (section 5), and the record-update commit follows it. All measurements were
taken on the final tree with Node 26.13.0 and npm 11.20.0 on local macOS; CI uses
Ubuntu with Node 26.

## 1. Candidate state

- **23/28 families ported**, 5 pending: `ColorInput` and `NumberInput` (R95-19),
  `Counter` and `ProgressBar` (R95-23), `DatePicker` (R95-25).
- **14 pending API names** (7 values, 7 types), from `npm run check:api`: R95-19
  `ColorInput`, `NumberInput`, `ColorInputProps`, `NumberInputProps`; R95-23 `Counter`,
  `ProgressBar`, `CounterProps`, `ProgressBarProps`; R95-25 `DatePicker__UNSTABLE`,
  `DatePickerProps`; R95-26 `NumberField`, `Progress`, `NumberFieldProps`,
  `ProgressProps`.
- **6 implementation files still import styled-components**:
  `src/ColorInput/ColorInput.tsx`, `src/Counter/Counter.tsx`, `src/Counter/Digit.tsx`,
  `src/DatePicker/DatePicker.tsx`, `src/NumberInput/NumberInput.tsx` and
  `src/ProgressBar/ProgressBar.tsx` (stories and specs excluded).

## 2. Verification run

Every command below exited 0 on the final tree. The captures were taken during the session; every figure is reproducible with the command in the table.

| Command | Result |
| --- | --- |
| `npm run lint` | clean (`oxlint src`) |
| `npm run typescript` | clean (96 `src` files) |
| `npm test` | 36 files, 555 tests passed |
| `npm run build` | `dist/index.mjs` 204,959 B, `dist/index.cjs` 167,701 B, `dist/index.css` 123,964 B; 95 `.d.ts` files; 98 files under `dist` |
| `npm run check:api` | `Supported: 51 values, 58 types`; `Additions: 17 names (4 values, 13 types)`; `Replacements: 4 absent`; `Pending: 14 names (7 values, 7 types)`; `PASS`; `PASS self-test: removing a supported name fails the check` |
| `npm run check:package` | `PASS`; `Consumer types: OK` |
| `npm run check:consumer` | 51 PASS lines (46 before this task); `Consumer smoke test PASSED` |
| `npm run check:migration` | `Progress: 23/28 families migrated`; `Stories (reported separately): 29 files, 5 mention styled-components`; `Specs (reported separately): 39 files, 0 mention styled-components`; `Compiler scope: in sync (96 src files covered)`; `Leakage check PASSED.` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run check:visual` | `VISUAL: 148 cases, 14 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19`; `unexpected: 0`; `resolved: 0`; `known differences: 50 cases recorded (R95-11: 3, R95-12: 4, R95-13: 9, R95-14: 3, R95-16: 3, R95-17: 6, R95-18: 2, R95-21: 6, R95-22: 5, R95-24: 9)`; `within floor: 0`; `VISUAL: PASS` |
| `npm run check:visual:self-test` | `SELF-TEST: 18 PASS, 0 FAIL` |
| `npm run build-storybook` | success; 39 story entries in `storybook-static/index.json` |

## 3. Packed artifact

The captures for the final-tree run were taken during the session; every figure is reproducible with the command in the table.

| Command / measure | Result |
| --- | --- |
| `npm pack` | 101 files; tarball `react95-tailwind-0.0.0-development.tgz` 158,065 B (npm 158.1 kB); unpacked 660,605 B (npm 660.6 kB) |
| Tarball contents | 98 files under `dist/**` (95 `.d.ts` + `index.cjs`, `index.mjs`, `index.css`), plus `LICENSE` (1,068 B), `README.md` (7,909 B), `package.json` (2,499 B) |
| npm-reported digest | shasum `948d6177f7e17cdd845edbf419b78420f1c1e691`; integrity `sha512-l+Gofn8q9c0uEbuLfPRRCmF+rmtbRIM11vkNXt4Fh6NFNyv9K37rOrs7QkgNQSx/4c6jdKfDaJ0z2WPfXLYjjw==` |
| `npm publish --dry-run` (bare, no token) | **exits 1**: `npm error You must specify a tag using --tag when publishing a prerelease version.` Also warns `npm pkg fix`: `"repository" was changed from a string to an object`, `"repository.url" was normalized to "git+ssh://git@github.com/yethranayeh/react95-tailwind.git"` |
| `npm publish --dry-run --tag next` | exits 0: 101 files, package 158.1 kB, unpacked 660.6 kB, `Publishing to https://registry.npmjs.org/ with tag next and public access (dry-run)` |
| `npm publish --dry-run --tag latest` | exits 0, but `--tag latest` would point `latest` at a prerelease (`0.0.0-development`); the record recommends `--tag next` or a stable version |
| `npm view react95-tailwind version` | exit 1, `E404 Not Found` — the package is not on npm |

No token was used for the dry-runs and nothing was published.

**Fonts.** `dist/index.css` has 2 base64 WOFF2 `@font-face` blocks, family
`ms_sans_serif`, weights 400 and 700, payloads 8,680 and 8,352 characters, and 60
`[data-theme=` selectors. The tarball ships no font files and no `license.txt` or
`readme.txt`; the README in the tarball carries the FontStruct attribution and the
CC BY-SA 3.0 link. The original `.ttf` files and their `license.txt`/`readme.txt` stay in
the repo under `src/assets/fonts/src/`. The owner confirmed on 2026-12-15 that the
reference ships the font embedded the same way and that there is no font licence file to
add; package contents stay unchanged.

**`package.json` shape.** The package has `main`, `module` and `types`, `files: ["/dist"]`,
dependencies and peer dependencies, and **no `exports` map and no `sideEffects`**. The
README's deep CSS import works because there is no `exports` map. R95-30 plans an
`exports` map and must preserve the root, CSS and theme entry points.

## 4. Documented surface

Each README and `docs/Migration.stories.mdx` claim was checked against the tree and the
packed tarball. All are true unless stated.

| Claim | Verdict |
| --- | --- |
| Package is not on npm | True — `npm view` returns 404 |
| Tarball ships 101 files: `dist/**`, `LICENSE`, `README.md`, `package.json` | True — 98 under `dist/**` plus those 3 root files |
| 23 of 28 families ported | True — `check:migration` 23/28, 5 pending |
| React `>= 19.0.0` peers (`react` and `react-dom`) | True |
| JS bundles import no CSS | True — grep of packed `dist/index.mjs` and `dist/index.cjs` finds 0 `.css` references |
| `react95-tailwind/dist/index.css` resolves in ESM and CJS and exists | True — consumer check resolves and stats it in both formats |
| 60 themes | True — `check:themes` and 60 `[data-theme=` selectors in `dist/index.css` |
| `Theme` is `name` plus 30 colour fields | True — `src/types.ts` |
| Provider renders one `display: contents` element with `data-theme` | True — SSR markup asserted (`display:contents`, `data-theme="original"`) |
| Nested provider scopes its subtree with a distinct `data-theme` | True — nested SSR assertion |
| Custom `Theme` becomes inline `--t-*` variables | True — `data-theme="sunset"` and `--t-material:#f4a261` asserted |
| Unknown theme name falls back to `original` | True — asserted with `no-such-theme` |
| `useTheme` outside a provider is safe with a no-op setter | True — returns `original` and a callable no-op `setTheme` |
| SSR markup carries the scope and its `data-theme` | True — asserted through `renderToString`; **no client mount/hydration test was run** |
| `styleReset` is a plain string containing `@layer base` | True — asserted in the consumer check |
| Font claims | True as recorded in section 3; the owner confirmed on 2026-12-15 that there is no font licence file to add |
| Ten legacy aliases are the same values as their targets | True — asserted in ESM and CJS |
| `NumberField`/`Progress` shims and `StyledScrollView`, `StyledColorInput`, `StyledMenuListItem`, `StyledListItem` absent | True — not exported; `StyledButton` is the supported plain alias of `Button` |
| README "656 kB unpacked" | **False** — 656 kB was stale; the measured unpacked size is 660.6 kB, corrected in `d2dcba4` |

**Consumer coverage.** `npm run check:consumer` installs the packed tarball into a fresh
React 19.3.1 fixture and exercises it in both ESM and CJS. `415757f` extends
`scripts/check-consumer.mjs` with stylesheet resolution, custom `Theme`, nested scope,
unknown-name fallback, outside-provider `useTheme`, and the `@layer base` assertion in
`styleReset`; it prints 51 PASS lines (46 before this task). The fixture's own `tsc`
accepts the emitted declarations (`PASS fixture declarations type-check against the
installed package`).

## 5. Release workflow (updated in `8a70452`)

`.github/workflows/release.yml` is now build-only. Commit `8a70452` (owner-approved
release-hygiene follow-up, 2026-12-15) removes the `Deploy library` step, which ran
`npx semantic-release` when `secrets.NPM_TOKEN != ''`, and removes the `HAS_NPM_TOKEN`
and `NPM_TOKEN` env wiring. Publication is the owner's manual action.

The workflow still triggers on push to `master`, `next`, `beta`, `alpha` and `*.x`, and
keeps the repository guard (`yethranayeh/react95-tailwind`), checkout, setup Node 26,
`npm ci` and `npm run build`. No `permissions:` block or tag handling is needed now.

The earlier findings — the unpinned `npx semantic-release`, the shallow checkout and the
missing CI gate — described the removed step and no longer apply.

**`.npmrc` and `.npmrc.local` are ignored** (`.gitignore`, `8a70452`), so a local token
file cannot be committed.

## 6. Open items and owner decisions

1. **Release workflow — closed (2026-12-15).** The owner approved removing the
   auto-publish step; `8a70452` makes the workflow build-only (section 5).
2. **Manual publish tag:** use `--tag next` (or publish a stable version); bare
   `npm publish` fails on `0.0.0-development`.
3. **Font licence — closed (2026-12-15).** The owner confirmed the reference ships the
   font embedded the same way and there is no font licence file to add; package contents
   stay unchanged.
4. **`.npmrc` gitignore — closed (2026-12-15).** Commit `8a70452` ignores `.npmrc` and
   `.npmrc.local`.
5. **1.0 blockers:** the five pending families and 14 pending names (R95-19, R95-23,
   R95-25) remain open; R95-30 and R95-31 stay deferred.
6. **No `exports` map yet:** the deep CSS path depends on its absence; R95-30 must
   preserve the root, CSS and theme entry points.

## 7. Checks on this record

- `git diff --check` exits 0.
- `ruby -ryaml -e 'YAML.load_file(".github/workflows/release.yml")'` exits 0.
- `git check-ignore -v .npmrc .npmrc.local` exits 0.
- Every commit hash cited here exists (`git cat-file -e`).
- Both dry-run publish commands were rerun on the final tree and the figures above match
  their output.
- The record contains no unresolved placeholder markers.
