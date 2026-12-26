# R95-43 Flex, spacing steps and VisuallyHidden — decision record

Date 2026-12-26. Task R95-43 (parent R95-41). Adds `Flex` and `VisuallyHidden`
and six `--space-*` custom properties. Additive only: no changes to existing
components and no new props on them. The portfolio's
`src/components/Styled/Flex.tsx` + `Flex.module.scss` is the source of the
`Flex` API and defaults; the portfolio itself is not modified. This record pins
the names, defaults, exports and rationale before any code exists.

## 1. Public API

New root exports via `src/Flex/index.ts`, `src/VisuallyHidden/index.ts` and
`src/index.ts`:

- `Flex`, `FlexProps`, `VisuallyHidden`, `VisuallyHiddenProps`.

```ts
type FlexProps = {
  children?: React.ReactNode;
  as?: ElementType; // default 'div'
  direction?: 'row' | 'column'; // default 'row'
  wrap?: 'wrap' | 'nowrap'; // default 'nowrap'
  justify?:
    | 'flex-start'
    | 'flex-end'
    | 'center'
    | 'space-between'
    | 'space-around'; // default 'flex-start'
  align?:
    | 'flex-start'
    | 'flex-end'
    | 'center'
    | 'baseline'
    | 'stretch'; // default 'flex-start'
  alignContent?:
    | 'flex-start'
    | 'flex-end'
    | 'center'
    | 'space-between'
    | 'space-around'
    | 'stretch'; // default 'flex-start'
  gap?: string | number; // number is px; default 0
  grow?: boolean; // default false
  padding?: string | number; // number is px; string passed through; default 0
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

type VisuallyHiddenProps = {
  children?: React.ReactNode;
  as?: ElementType; // default 'span'
} & React.HTMLAttributes<HTMLElement> &
  CommonStyledProps;
```

- `gap` and `padding`: a number is px, a string is passed through unchanged,
  so multi-value strings and `var(--space-*)` work. Default 0.
- `grow` when true: `flex: 1 1 0%` plus `min-width: 0; min-height: 0`
  (Tailwind `flex-1 min-w-0 min-h-0`) — it takes free space and may shrink
  below its content in either axis. When false/omitted, no flex class.
- `as` is destructured so it never leaks as an invalid DOM attribute. Both
  components `forwardRef` to the root element (`Flex`: `HTMLDivElement`,
  `VisuallyHidden`: `HTMLElement`) and set `displayName` `'Flex'` /
  `'VisuallyHidden'`. `className`, `style`, HTML attributes and
  `CommonStyledProps` follow the fork's conventions.

## 2. Flex defaults and implementation

The portfolio defaults are kept exactly, notably `align` and `alignContent`
default `flex-start`, unlike CSS `stretch` / `normal`. Its module sets
`display:flex`, flex-flow (direction + wrap), `align-content`, `align-items`,
`justify-content` and `gap` from CSS vars with those defaults on every `Flex`,
so nested `Flex` does not inherit an outer custom-property value.

Tailwind v4 utilities via `cn` (tailwind-merge): display `flex`; defaults
`items-start content-start`; map each direction/wrap/justify/align/alignContent
value to the matching utility. `gap` and `padding` are applied as inline style
(merged before the user's `style`, so user style wins); a `gap`/`padding`
inline style is emitted only when the prop is passed, so an omitted prop leaves
the CSS default 0 and consumer `className` gap/padding utilities are not
clobbered. `grow` is the utility classes `flex-1 min-w-0 min-h-0`. `className`
is merged last through `cn`.

Deliberately outside props (use `className` / `style`):

| Not a prop | Portfolio survey count |
| --- | --- |
| `flex: 1 1 auto` (auto basis) | 23x |
| `flex: none` / `0 0 auto` / `shrink: 0` | ~33x (incl. 28 `flex:none`) |
| `inline-flex` | 6 scss + 1 tsx |
| explicit flex-basis (200px, 264px) | 1x each |
| `order` | 0 |
| `align-self` | 2 |
| margin, width/height/min/max, position, overflow | dominate the rest |

Responsive overrides are likewise left to the consumer. These are one-off or
sporadic per call site, not a reusable API.

## 3. VisuallyHidden

Renders a root element (`as`, default `'span'`) with Tailwind's `sr-only`
utility merged via `cn`, which is already emitted in `dist/styles.css`. Its
declarations are equivalent to the portfolio's duplicated `.srOnly` rule in
`KeyboardProperties.module.scss` and `WindowSwitcher.module.scss`, with
`clip-path` instead of the legacy `clip`. Works on `<caption>` (`as='caption'`)
inside a table because it is absolutely positioned 1x1 and out of table layout
flow; verified in the browser layout test.

## 4. Spacing steps

New `:root` custom properties in `src/TailwindTheme/base.css` (imported by both
`styles.css` and `global.css` / `index.css`):

```css
--space-4: 4px;
--space-8: 8px;
--space-12: 12px;
--space-16: 16px;
--space-20: 20px;
--space-24: 24px;
```

Theme tokens currently carry only `--t-*` colours/shadows; these are new.
Theme-independent, so they are not in the generated `tokens*.css`. Names match
the portfolio's `tokens.scss`.

## 5. Stories, tests and plumbing

- Stories: `src/Flex/Flex.stories.tsx` title `'Layout/Flex'`;
  `src/VisuallyHidden/VisuallyHidden.stories.tsx` title
  `'Other/VisuallyHidden'`. Both added to `.storybook/main.ts`.
- jsdom specs `src/Flex/Flex.spec.tsx` and
  `src/VisuallyHidden/VisuallyHidden.spec.tsx` registered in `test/suites.ts`;
  `SPEC_COUNT` 43 -> 45.
- Browser layout harness `test/layout/` run by new script
  `npm run check:layout` in Chromium and Firefox (like `test/tabs`). Asserts:
  Flex layout, gap, padding, direction, wrap, justify, align, alignContent,
  grow/shrink, nested defaults; VisuallyHidden rect/clipping/accessible name
  and caption-in-table not changing table height; the six `--space-*` computed
  values and usable in CSS.
- `scripts/api-surface.json`: additions/supported entries for `Flex`,
  `FlexProps`, `VisuallyHidden`, `VisuallyHiddenProps`.
- `scripts/check-consumer.mjs`: `SUPPORTED_VALUES`, SSR render/types checks,
  and CSS needles for the spacing properties.
- `scripts/component-status.json` adds `Flex` and `VisuallyHidden` to
  migrated; `scripts/check-migration.mjs` `FAMILY_TOTAL` 30 -> 32.
- `README.md`: `## Status`, new sections `Flex`, `VisuallyHidden`, `Spacing`,
  and `## Development` lists `check:layout`. CI `visual` job runs
  `check:layout` after `check:tabs`.

## 6. Portfolio before/after evidence

Shown after implementation in a separate file,
`tasks/decisions/R95-43-portfolio-before-after.md`: the three real portfolio
modules `KeyboardProperties`, `WindowBars` and `ComputerWindow` before and
after as text, proving the props suffice. The portfolio stays untouched.

## 7. Measured stylesheet cost and checks

`dist/styles.css` bytes raw / gzipped with `zlib.gzipSync`:

| Stage | Raw | Gzip | Delta raw | Delta gzip |
| --- | --- | --- | --- | --- |
| Baseline before this change | 64103 | 11501 | — | — |
| After spacing steps only (`base.css`) | 64277 | 11556 | +174 | +55 |
| After `Flex` | 64661 | 11628 | +384 | +72 |
| After `VisuallyHidden` | 64661 | 11628 | +0 | +0 |

`VisuallyHidden` adds nothing because the `sr-only` utility was already emitted
in the baseline stylesheet. Final total: 64661 bytes raw, 11628 bytes gzipped,
+558 bytes raw / +127 bytes gzipped vs baseline. `npm run size`: `styles.css`
11.59 kB gzipped, limit 12 kB (the limit is not raised; all 6 entries pass).

Coordinator's final verification, all exit 0:

- `npm run build`
- `npm run lint`
- `npm run typescript`
- `npm test` (46 files, 799 tests)
- `npm run check:themes` (60 themes)
- `npm run size` (`styles.css` 11.59 kB / 12 kB; all 6 entries pass)
- `npm run check:tree-shaking` (Button-only 31243 B raw / 9908 B gzip)
- `npm run check:publint` (one existing `engines.node` suggestion, no errors)
- `npm run check:attw`
- `npm run check:api` (Supported: 63 values, 72 types; Additions: 29 names =
  9 values, 20 types)
- `npm run check:package`
- `npm run check:consumer` (includes cjs/esm `rendered Flex` and
  `rendered VisuallyHidden`)
- `npm run check:migration` (32/32 families; 33 stories / 45 specs with 0
  styled-components mentions; compiler 180 src files; leakage PASSED)
- `npm run check:theme` (19 assertions)
- `npm run check:tabs` (36 Chromium, 35 Firefox)
- `npm run check:layout` (77 Chromium, 77 Firefox)
- `npm run build-storybook`
- `npm run check:visual` (179 cases, 17 stages, 59 themes, 0 unexpected, 81
  known differences, 6 pixel cases; PASS; report in
  `test/visual/.out/report.json` and `report.md`)
- `npm run check:visual:self-test` (18 PASS, 0 FAIL;
  `test/visual/.out/self-test/self-test.json`)

## 8. Out of scope

- No changes to existing components, no new props on them.
- No responsive props, order, align-self, margin, sizing, position or overflow
  props; use `className` / `style`.
- The portfolio repository is read-only.
