# R95-6 Theme repair — decision record

Date 2026-12-13. Task R95-6. Commits `8577da9`, `6a49d1f`, `0168c34` and `1b6c372`. The yardstick is the R95-8 harness
(`npm run check:visual`) and the theme surface R95-9 recorded. This record says what was wrong,
what maintains the palettes now, why the generated selector looks the way it does, what the
provider promises, and what the JS colour values cost.

## 1. What was wrong

| Symptom | Cause | Fix |
| --- | --- | --- |
| The palettes could not be rebuilt | the generator read `src/common/themes`, which `6990645` deleted, so `tokens.css` had no source | 60 themes authored in `src/TailwindTheme/themes.ts`; `npm run themes` regenerates `tokens.css` from it |
| `useTheme().theme` went stale, and JS could not read a colour | the hook returned the name from the prop, and `setTheme` wrote the DOM without updating context, so the hook kept the old name; `src/TailwindTheme/tokens.ts` held a `var(--t-*)` map with no consumer | the hook returns the resolved `Theme` with literal values, and `setTheme` updates state; `tokens.ts` is deleted |
| Nested providers competed for one attribute, and unmounting one left its value behind on `<html>` | the provider wrote `data-theme` on `document.documentElement` in an effect and again in `setTheme`, with no cleanup and no scoping | the provider renders its own scope element (section 4) |
| A scoped provider changed `--t-*` on its subtree but nothing painted | `@theme` declared `--color-*: var(--t-*)` on `:root`; a custom property that references another variable resolves where it is declared, so utilities and component CSS inherited a colour resolved once at the document root | `@theme inline` makes utilities reference `--t-*` at the element, and the bevel/component CSS reads `--t-*`; the public `--color-*` aliases are still emitted on `:root` for consumers that use them directly (`0168c34`) |
| The server markup carried no theme | the effect does not run during SSR, so first paint used whatever `data-theme` the document already had | the attribute is part of the provider's rendered markup |
| `monochrome` resolved to nothing | the fork-only block was empty, so it was dropped from the built CSS | `monochrome` is derived from `original` by luminance, like a greyscale photograph of it |
| 29 themes computed the original palette | `:root, [data-theme="original"]` ties on specificity with `[data-theme=x]`, and the generator writes the themes alphabetically, so the original block overrode the 29 blocks sorted before it (`aiee` through `olive`) | `:root:not([data-theme]), [data-theme="original"]` (section 3) |

The 29 affected themes are the ones alphabetically before `original`: `aiee` through `olive`.
Measured with `data-theme=blue`, the fork computed `--t-material: #c6c6c6` and
`--t-border-dark: #848584`, the original palette, although the blue block was correct.

## 2. Maintained source and generation

`src/TailwindTheme/themes.ts` is the source of truth: 60 themes as typed runtime data with
literal colour values, 59 copied from `react95@4.0.0` plus the fork-only `monochrome`.

- `npm run themes` rewrites `src/TailwindTheme/tokens.css`; `npm run check:themes` regenerates it
  in memory and exits 1 on any drift, so the CSS cannot be hand-edited into disagreement.
- The generator compiles `themes.ts` in memory and imports it, so the source is type-checked and
  the generator never parses it as text.
- `monochrome` is authored, not computed at build time: each of its channels is the Rec. 709
  luminance of the matching `original` value, which keeps the palette's contrast relationships
  and leaves the generator a plain map of literals.
- `coldGray` and `lilacRoseDark` carry an undeclared `background` value in the reference. It is
  preserved in the generated CSS and stays outside the public `Theme` type, which keeps the
  reference's 31 fields: `themes.ts` widens its own `ThemeData` with `background?: Color`. A
  custom `Theme` object therefore cannot set it, and nothing in the CSS depends on it.

## 3. The generated selector

| Candidate | Effect |
| --- | --- |
| `:root, [data-theme="original"]` (old) | ties with every theme selector; alphabetical output order puts the original block after 29 of them, which then compute the original palette |
| emitting the original block first | only works while nothing else emits `:root`; output order becomes load-bearing, and the next `:root` rule wins again |
| dropping `:root` | original is scoped correctly, but a document with no `data-theme` gets no `--t-*` values at all and first paint is unstyled |
| `:root:not([data-theme]), [data-theme="original"]` (chosen) | the first selector is more specific than any `[data-theme=x]` but matches only when no theme is set, so it is the default on first paint; the second keeps `original` selectable inside a scoped provider, where `:root` no longer matches |

The pair is required: `:root:not([data-theme])` stops matching as soon as any provider or
consumer sets the attribute, so `original` needs its own attribute selector to be re-selectable.
Every other theme keeps the plain `[data-theme="<name>"]` form.

## 4. Provider contract

| Concern | Behaviour |
| --- | --- |
| `theme` prop | a `ThemeName` or a `Theme` object; it sets the theme and wins whenever it changes, compared by identity during render, not in an effect |
| `setTheme` | accepts a name or an object and applies it immediately; the value holds until the `theme` prop next changes |
| `useTheme()` | returns `{ theme, setTheme }`; `theme` is the resolved `Theme` object with literal colour values, never a name and never `var()` |
| Scope | one `div` with `display: contents` carrying `data-theme`, so children are laid out as if it were absent; nested providers scope their own subtree, and unmounting one restores the inherited theme with no restore bookkeeping |
| `<html>` | never written by the provider. A document-wide theme is the consumer's `data-theme` on `<html>`, which is also what gives first paint |
| Custom objects | applied as inline `--t-*` variables on the scope element, so a custom subtree works next to an unaffected sibling; a name picks the generated block instead |
| SSR | the scope element and its attribute are part of the server markup, so hydration does not flash or mismatch |
| Outside a provider | the context default is `themes.original` and a no-op `setTheme`, so `useTheme()` is safe to call anywhere |
| Unresolvable name | falls back to `themes.original` rather than rendering no `--t-*` values |

## 5. JS colour values and the bundle trade-off

The palettes are now JS data, so they ship in the bundle: `dist/index.cjs` grew from 34.74 kB to
90.48 kB raw (11.36 kB to 20.03 kB gzip). That is the price of the hook returning colours a
consumer can actually use — a canvas fill, an inline style, a chart series — without reading a
computed style per access, and it also removes the DOM write the old provider did on mount. The
cost is accepted: the palettes are the library's own data, they compress well, and consumers who
only use CSS token utilities pay for strings they do not read, but not for any new runtime.

## 6. Measured result

`npm run check:visual` against `react95@4.0.0`: 211 differing computed keys to 0, 32 recorded
cases to 0 unexpected and 0 resolved, and every pixel case identical (32 recorded maxima to none
required). `test/visual/baselines/exceptions.json` is emptied to `"cases": {}` — the required
state for the task, 0 recorded differences. Emptying the file also required the self-test's D group
to fall back to a synthetic recorded maximum on a real case, since the file no longer records one;
no assertion and no budget changed. `tokens.css` holds 60 blocks, all populated, and
`npm run check:themes` reports it up to date with no hand edits. `npm run check:theme` is the
browser check that found the `@theme` defect in section 1; it is 19 assertions — computed
background and border for the document default, a named scope, a custom `Theme` object and a
nested scope, the Button's `::before` bevel, a runtime switch read back through `useTheme()`, the
unmount fallback to the outer theme, and `documentElement` never being written.

## 7. Verification

`npm run themes`, `npm run check:themes`, `npm run lint`, `npm run typescript`, `npm test`,
`npm run build`, `npm run check:api`, `npm run check:package`, `npm run check:consumer`,
`npm run check:migration`, `npm run check:visual`, `npm run check:visual:self-test` and
`npm run check:theme`.

All of them pass on the final tree, after the four commits above.

## 8. Limits

- A custom `Theme` object must be stable (memoised): the provider compares the prop by identity,
  so an object rebuilt on every render counts as a new theme and re-renders its subtree.
- The provider adds one layout-transparent `div`. `display: contents` keeps it out of layout, but
  it is still a DOM node: `:first-child`, `.parent > *` and similar selectors see it, and it has
  no box of its own for `data-theme`-scoped CSS that expects one.
- The browser checks (`check:visual`, `check:visual:self-test`, `check:theme`) run in Chromium
  only; Safari and Firefox are not measured.
- The extra bundle weight is real for CSS-only consumers: every consumer of the package gets the
  60 palettes as JavaScript whether or not it calls `useTheme()`.
