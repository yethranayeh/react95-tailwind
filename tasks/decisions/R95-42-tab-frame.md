# R95-42 TabFrame — decision record

Date 2026-12-26. Task R95-42. `TabFrame` is an additive wrapper that composes
with the existing `Tabs` and `TabBody` so that, in a fixed-height parent,
`Tabs` + `TabBody` fill exactly that height with no outer scrolling, and
overflowing content scrolls inside the `TabBody` frame. Standalone `Tabs` and
`TabBody` keep their exact current DOM and computed classes, so `check:visual`
stays unchanged and no intentional difference from the reference is recorded.

## 1. Why a wrapper

Today `TabBody` is `relative block h-full p-[16px]` and `Tabs` is a `relative
box-content` flex child. In a fixed-height parent that lets tall content run out
of the parent and adds the tab row's height to the parent's scroll height: the
outer parent scrolls, the tab row does not stay put, and the frame does not
fill the parent. A new wrapper is the part R95-42 item 4 permits; the existing
components' own output does not change.

`TabFrame` owns layout and scrollbars only, never selection. It renders a flex
column root (`flex h-full min-h-0 flex-auto flex-col`); a `Tabs` placed inside
it gets `shrink-0` so the tab row keeps its height; a `TabBody` placed inside it
becomes a non-scrolling frame (`flex-auto min-h-0 overflow-hidden p-0`) with an
inner `overflow-auto p-[16px]` scroll div, so the frame, bevel and tabs stay put
and only the content scrolls. In an auto-height parent the frame stays
content-height. The browser layout tests below verify the layout in Chromium and
Firefox; the classes needed no adjustment.

The selected tab still overlaps the frame: the frame stays `relative`, and the
tabs keep their existing placement above it.

## 2. Public API

New root exports via `src/Tabs/index.ts` (already re-exported by `src/index.ts`):

- `TabFrame` — component, `forwardRef` to the root element, `displayName`
  `TabFrame`.
- `TabFrameProps` — type.

```ts
type TabFrameProps = {
  children?: React.ReactNode;
  scrollbars?: 'native' | 'drawn';
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;
```

- `scrollbars` defaults to `'native'`: the inner scroll div scrolls with native
  scrollbars. `'drawn'` is opt-in, like `ScrollView`, and renders the existing
  `Scrollbars` component over the inner scroll div; the outer frame is
  `relative`, border 2 and padding 0, so `Scrollbars`' `absolute inset-0`
  covers the inner scroll border box exactly with no inset style.
- `as` (from `CommonStyledProps`) defaults to `'div'` and is destructured so it
  never leaks as an invalid DOM attribute.
- No new props on `Tabs` or `TabBody`. No other additions to the public API.

## 3. Internal context

`src/Tabs/TabFrameContext.ts` is an internal React context carrying
`{ scrollbars: 'native' | 'drawn' }`, default `null` outside a `TabFrame`. It is
not exported from the package. `Tabs` reads it only to append `shrink-0` inside
a tab frame; outside a tab frame its class output is byte-identical to before.
`TabBody` reads it to switch between the standalone single-div render and the
frame + inner scroll div render.

## 4. Browser layout tests

`test/tabs/` (not `test/visual`) builds a Vite fixture at the repository root
into `test/tabs/.out`, serves it statically once, and runs the same assertions
in Chromium and Firefox:

- a. Fixed-height 420x300 parent, short content (`a tab frame fills parent
  height`, `a tab frame starts at parent top`, `a tabs sit at tab frame top`,
  `a body frame bottom aligns tab frame bottom`): parent has no outer scroll
  (`scrollHeight === clientHeight`), the tab frame fills the parent, `Tabs` sits
  at the tab frame top, the `TabBody` frame bottom aligns with the tab frame
  bottom, and the inner scroll div has no overflow.
- b. Fixed-height 420x300 parent with tall content, default `'native'` and
  `'drawn'`: no outer scroll; inner overflows; `scrollTop` reaches the maximum;
  before and after scrolling the `Tabs` rect and frame rect are unchanged.
  Drawn Firefox: `.w95-scrollbar-track` exists inside the frame, the inner div
  has `w95-scrollbar-hidden` and `padding-right: 42px`. Drawn Chromium: no
  drawn track, inner keeps `custom-scrollbar`, and its 26px styled bar is
  configured (`::-webkit-scrollbar` width 26px; layout width >= 20px where the
  platform reserves scrollbar space). Native keeps the styled native bar in
  both browsers. macOS headless uses overlay scrollbars that take no layout
  width, so the harness asserts the measurable bar width only when the platform
  reserves one and always asserts the styling class/pseudo width.
- c. Auto-height parent, short and tall content, beside a standalone `TabBody`
  of the same content and width: frame height equals the standalone height
  within 1px, inner has no overflow, short body is content-sized (< 100px), tall
  body expands (> 300px) and the parent grows with it.
- d. Selected tab joins the frame: selected tab rect bottom overlaps the frame
  top, and a pngjs pixel sample shows the frame background/material under the
  selected tab centre on the frame's top border row, while a point right of the
  tab row on the same row is the frame top border colour.

Result: 36 assertions passed in Chromium, 35 in Firefox (the extra Chromium
assertion is the drawn-mode native bar branch; the two browser branches differ).
No change to `src/Tabs` was needed once the layout classes were tested.

## 5. API, README and CI plumbing

- `scripts/api-surface.json`: `TabFrame` added to `supported.values` and
  `additions.values`; `TabFrameProps` to `supported.types` and
  `additions.types`; all four lists stay sorted.
- `scripts/check-consumer.mjs`: `TabFrame` added to `SUPPORTED_VALUES`; the Tabs
  SSR section asserts the `TabFrame` export, renders
  `<TabFrame scrollbars='drawn' data-testid='tabs-frame'>` around `Tabs` and
  `TabBody`, and checks the HTML contains `data-testid="tabs-frame"`,
  `role="tabpanel"`, `custom-scrollbar` and the body text (new PASS line
  `rendered TabFrame`).
- `README.md`: new `## TabFrame` section after `## Scrollbars` covering the
  additive wrapper, fixed-height and auto-height behaviour, the `scrollbars`
  prop, the fixed-height `Window` example, root exports, and unchanged
  standalone `Tabs`/`TabBody`; the `## Status` line lists `TabFrame` among the
  additive components, and `## Development` lists `npm run check:tabs`.
- `package.json`: `check:tabs` script. `.github/workflows/ci.yml`: after the
  theme check in the `visual` job, installs Firefox and runs `check:tabs`.
- `src/Tabs/Tabs.stories.tsx` adds `TabFrameStory` (a resizable `Window` with
  short, tall and scrolling tabs, story name `in frame with fixed height`);
  `build-storybook` validates it.

## 6. Measured stylesheet cost and checks

`dist/styles.css` before this change (pre-change build, 64082 bytes raw, 11495
bytes gzipped with `zlib.gzipSync`) vs after `npm run build` (64103 bytes raw,
11501 bytes gzipped): +21 bytes raw, +6 bytes gzipped. `npm run size`:
`styles.css` 11.46 kB gzipped, limit 12 kB (no decrease printed).

Coordinator's final verification, all exit 0:

- `npm run build`
- `npm run lint`
- `npm run typescript`
- `npm test` (44 files, 758 tests)
- `npm run check:themes` (60 themes)
- `npm run size` (`styles.css` 11.46 kB / 12 kB; all 6 entries pass)
- `npm run check:tree-shaking` (Button-only 31243 B raw / 9917 B gzip)
- `npm run check:publint` (one existing `engines.node` suggestion, no errors)
- `npm run check:attw`
- `npm run check:api` (Supported: 61 values, 70 types; Additions: 25 names =
  7 values, 18 types)
- `npm run check:package`
- `npm run check:consumer` (includes cjs/esm `rendered TabFrame`)
- `npm run check:migration` (30/30 families; 31 stories / 43 specs with 0
  styled-components mentions; compiler 176 src files; leakage PASSED)
- `npm run check:theme` (19 assertions)
- `npm run check:tabs` (36 Chromium, 35 Firefox)
- `npm run build-storybook`
- `npm run check:visual` (179 cases, 17 stages, 59 themes, 0 unexpected, 81
  known differences, 6 pixel cases; PASS)
- `npm run check:visual:self-test` (18 PASS, 0 FAIL)

## 7. Out of scope

- Selection, `value`/`onChange`, and keyboard handling: unchanged, still owned
  by `Tabs`.
- No change to standalone `Tabs`/`TabBody` output; the stylesheet grows only by the new utilities measured in section 6.
