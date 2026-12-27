<h1 align="center">React95 Tailwind</h1>

<p align="center">
  <a href="https://github.com/yethranayeh/react95-tailwind/actions/workflows/ci.yml"><img src="https://github.com/yethranayeh/react95-tailwind/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/yethranayeh/react95-tailwind/actions/workflows/release.yml"><img src="https://github.com/yethranayeh/react95-tailwind/actions/workflows/release.yml/badge.svg" alt="release status" /></a>
</p>

> [!IMPORTANT]
> This is a React 19 / Tailwind CSS v4 port of [react95@4.0.0](https://github.com/react95-io/react95), rebuilt and verified against a pinned reference by this agent pipeline. The project began as a way to test and experiment with [Jules](https://jules.google.com/); it is now developed in OpenCode with [opencode-orchestrator](https://github.com/yethranayeh/opencode-orchestrator) agents, and its planning and task tracking are done on a [Zinn](https://github.com/yethranayeh/zinn) board.

<p align="center">
  <b>Refreshed</b> Windows95 UI components for your modern React apps. <br /> Rebuilt with Tailwind CSS 🚀</p>

![hero](https://user-images.githubusercontent.com/28541613/81947711-28b05580-9601-11ea-964a-c3a6de998496.png)

## Status

**28 of 28** component families are ported and verified against `react95@4.0.0`, and `MessageBox`,
`Scrollbars`, `TabFrame`, `Flex` and `VisuallyHidden` are included as additive components. No family is
pending; every component is reachable from the package root. The `Table` family additionally supports
opt-in dense, sticky-header, selectable/numeric and scroll-region options without changing its default
output.

## Install

`react95-tailwind` is on npm. Version 1.1.0 adds tree-shakable JavaScript and the opt-in smaller
stylesheets; it is additive over 1.0.0. Install it and import both the components and a
stylesheet:

```sh
npm install react95-tailwind
```

The package is tree-shakable: use named imports from `react95-tailwind` and only what you import
ends up in your bundle.

```jsx
import { Button, Window } from 'react95-tailwind';
import 'react95-tailwind/styles.css';
```

`react95-tailwind/styles.css`, `react95-tailwind/themes/<name>.css` (for example
`themes/candy.css`) and `react95-tailwind/fonts.css` are new opt-in paths in 1.1. `styles.css` has
the component styles and the default `original` theme. Optionally add any other theme with
`import 'react95-tailwind/themes/<name>.css';` and the bundled MS Sans Serif font with
`import 'react95-tailwind/fonts.css';`. The all-in-one stylesheet from 1.0.0,
`react95-tailwind/dist/index.css` (also `react95-tailwind/index.css`), keeps working unchanged: it
carries every theme and the fonts embedded, exactly as in 1.0.0. Both paths are valid; prefer
`styles.css` when you want the smaller sheet. See [Stylesheet](#stylesheet) below.

React `>= 19.0.0` is required (peer dependencies `react` and `react-dom`). React 16.8 through 18
are not supported.

From source, for working on the library itself (not the install path for apps): clone, run
`npm install && npm run build && npm pack`, then install the resulting tarball.

The published tarball contains 672 files, 1,127,548 bytes (1127.5 kB) unpacked: `dist/**`,
`LICENSE`, `README.md`, `package.json`.

## Stylesheet

The JavaScript entry does not import any CSS; import the stylesheet explicitly. (1.0.0 behaved
the same way.)

```js
import 'react95-tailwind/styles.css';
```

It contains the structural component CSS, Tailwind's preflight and utilities, and only the
default `original` theme; no fonts.

Two optional sheets sit beside it:

- **Another theme:** `import 'react95-tailwind/themes/<name>.css';` for any of the 60 themes
  (for example `themes/candy.css`). `original` is already in `styles.css`. These are CSS files,
  not JavaScript modules.
- **The bundled font:** `import 'react95-tailwind/fonts.css';` loads MS Sans Serif as real
  `.woff2` files (400 and bold) with `font-display: swap`; browsers fetch them only when the
  family is used. Skip it to use your own font.

The all-in-one stylesheet from 1.0.0, `react95-tailwind/dist/index.css` (also
`react95-tailwind/index.css`), keeps working unchanged: it still contains all 60 themes and the
base64-embedded fonts exactly as in 1.0.0. It is the right choice if you already import it or want
everything in one file; `styles.css` with only the theme and font files you use is the smaller
option.

## Quick start

```jsx
import {
  Button,
  MenuList,
  MenuListItem,
  Separator,
  ThemeProvider,
  Window,
  WindowContent,
  WindowHeader,
} from 'react95-tailwind';

import 'react95-tailwind/styles.css';

const App = () => (
  <ThemeProvider theme='original'>
    <Window>
      <WindowHeader active>react95-tailwind</WindowHeader>
      <WindowContent>
        <MenuList>
          <MenuListItem>🎤 Sing</MenuListItem>
          <MenuListItem>💃🏻 Dance</MenuListItem>
          <Separator />
          <MenuListItem disabled>😴 Sleep</MenuListItem>
        </MenuList>
        <Button>Ok</Button>
      </WindowContent>
    </Window>
  </ThemeProvider>
);

export default App;
```

## MessageBox

`MessageBox` is an additive component (not part of `react95@4.0.0`) for a modal-style message
dialog. The application supplies the icon; the library ships no Windows icons.

```jsx
import { useState } from 'react';
import { Button, MessageBox } from 'react95-tailwind';

const ConfirmDelete = ({ onDelete }) => {
  const [open, setOpen] = useState(true);
  if (!open) return <Button onClick={() => setOpen(true)}>Delete</Button>;
  return (
    <MessageBox
      title='Confirm'
      icon={<span aria-hidden='true'>⚠️</span>}
      buttons={[
        { label: 'Yes', default: true, onClick: () => { setOpen(false); onDelete(); } },
        { label: 'No', onClick: () => setOpen(false) }
      ]}
      onCancel={() => setOpen(false)}
    >
      <p>Delete this file?</p>
      <p>This cannot be undone.</p>
    </MessageBox>
  );
};
```

Public API:

- `title: string` — the window header and the accessible name (`aria-labelledby`).
- `children?: React.ReactNode` — the body, linked with `aria-describedby`.
- `icon?: React.ReactNode` — optional, supplied by the application.
- `buttons: { label; onClick?; default?; disabled? }[]` — the button marked `default` receives
  initial focus and the primary dark frame; with no explicit `default`, the first button is used.
- `onCancel?: () => void` — called on Escape.
- `placement?: 'page' | 'window'` — default `'page'`: a fixed `inset-0` overlay over the viewport
  with `aria-modal` and a focus trap. `'window'` covers the nearest positioned ancestor with an
  absolute overlay, leaves the rest of the page usable, and expects the consumer to make the rest
  of that window inert.
- Focus is trapped with Tab/Shift+Tab, and focus returns to the previously focused element on
  unmount.

It works in all themes and wraps at 320px.

## Scrollbars

`Scrollbars` is an additive component (not part of `react95@4.0.0`) that draws Windows 95
scrollbars where the browser cannot: `::-webkit-scrollbar` is Chrome/Safari only, and Firefox gets
the drawn bars. It is off by default — `ScrollView` and multiline `TextInput` stay visually and
behaviourally identical unless they opt in with `scrollbars='drawn'` (`'native'` is the default).
Touch-only pointers keep the browser's own bars unstyled; WebKit/Chrome uses the existing CSS bars;
Firefox gets the drawn overlay. The mode is chosen after mount, so SSR markup is unchanged.

```jsx
import { useRef } from 'react';
import { Scrollbars, ScrollView, TextInput } from 'react95-tailwind';

<ScrollView scrollbars='drawn' style={{ width: 300, height: 200 }}>
  …
</ScrollView>

<TextInput multiline scrollbars='drawn' rows={4} defaultValue='…' />
```

Used directly, a bare `<Scrollbars target={ref} />` must sit in a positioned parent whose padding
box matches the target's border box (the wrapper must not add padding or border that offsets it).
`ScrollView` and `TextInput` already provide this through the library's own `.inset-surface` / flat
wrapper classes, so the app does not position them.

```jsx
const ref = useRef(null);
<div style={{ position: 'relative', width: 300, height: 200 }}>
  <div ref={ref} style={{ width: '100%', height: '100%', overflow: 'auto' }}>…</div>
  <Scrollbars target={ref} />
</div>
```

Public API:

- `target: React.RefObject<HTMLElement | null>` — the element whose overflow is measured and
  scrolled.
- `variant?: 'default' | 'flat'` — default `'default'`; `'flat'` matches TextInput
  `variant='flat'`.
- Reserves a 26px gutter on each axis when bars are visible; bars appear only
  on overflow (vertical, horizontal, or both with a corner), and the thumb drags while the arrows and
  pages hold to repeat.
- Honours RTL, never steals focus, is hidden from assistive technology and never smooth-scrolls.
- Accepts `className`, `style`, `as` and a ref, following the library's conventions.
- `ScrollbarsProps` and `ScrollbarsVariant` are exported from the package root; the `scrollbars`
  prop exists on `ScrollView` and multiline `TextInput`.

## Table

`Table`, `TableHead`, `TableBody`, `TableRow`, `TableHeadCell` and `TableDataCell` are the
react95@4.0.0 table family. `TableHeadCell` takes `sort: 'asc' | 'desc' | null` (exposed as
`aria-sort`), `disabled`, and keyboard activation (Enter/Space) when given `onClick`. The default
table is unchanged; the options below are additive and opt-in.

```jsx
import {
  TABLE_DENSE_ROW_HEIGHT,
  Table,
  TableBody,
  TableDataCell,
  TableHead,
  TableHeadCell,
  TableRow
} from 'react95-tailwind';

<div style={{ height: 240 }}>
  <Table dense stickyHeader scrollbars='drawn'>
    <TableHead>
      <TableRow>
        <TableHeadCell sort='asc'>Name</TableHeadCell>
        <TableHeadCell sort={null} numeric>Size</TableHeadCell>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow selectable onClick={() => {}}>
        <TableDataCell>README.TXT</TableDataCell>
        <TableDataCell numeric>10</TableDataCell>
      </TableRow>
    </TableBody>
  </Table>
</div>
```

With `scrollbars='native'` or `'drawn'`, the scroll region fills a fixed-height or flex parent,
so size that parent (as the `<div style={{ height: 240 }}>` above does); a `style` on `Table`
goes to the `<table>` itself.

Public API:

- `Table`:
  - `dense?: boolean` — default `false`. Gives 24px rows (`TABLE_DENSE_ROW_HEIGHT`), 12px text, a
    fixed table layout, header cells with the button/focus treatment, truncated `whitespace-nowrap`
    cells, and no row hover unless the row is `selectable`. The default look is unchanged.
  - `stickyHeader?: boolean` — default `false`. Header cells become `sticky top-0` so they stay at
    the top of the table's scroll container.
  - `scrollbars?: 'none' | 'native' | 'drawn'` — default `'none'` (the existing single-wrapper
    render). `'native'` and `'drawn'` render a scroll region inside the table frame that fills its
    flex or fixed-height parent like `TabFrame`. `scrollRef` refs that scroll region, the existing
    `onScroll` moves to the scroll region in these modes (with `'none'` it stays on the `<table>`),
    and the region gets `tabIndex={0}` only when it overflows. `'drawn'` overlays `<Scrollbars />`.
- `TableRow`: `selectable?: boolean` — default `false`; adds the hover highlight and, together with
  an `onClick`, `tabIndex={0}` and Enter/Space activation. `selected?: boolean` — default `false`;
  adds the selected highlight. Both apply in a dense table; default rows keep their existing hover.
- `TableHeadCell` and `TableDataCell`: `numeric?: boolean` — default `false`; right-aligns the
  cell and applies `tabular-nums`.
- Dense sorted headers draw `▲` (asc) or `▼` (desc) in an `aria-hidden="true"` span after the
  label, so the visible label stays the accessible name and `aria-sort` holds the state; the
  default variant draws no arrow.
- `TABLE_DENSE_ROW_HEIGHT = 24` is exported from the package root (px): the dense row height, useful
  for virtual list maths.
- `Table` forwards its ref to the `<table>` element in every mode. The existing `TableProps`,
  `TableRowProps`, `TableHeadCellProps` and `TableDataCellProps` names are unchanged.

## TabFrame

`TabFrame` is an additive wrapper (not part of `react95@4.0.0`) around `Tabs` and `TabBody`.
Inside a fixed-height parent it makes the tab list and the body fill that parent exactly: the
outer parent does not scroll, the tabs and the frame's bevel stay put, and only the body content
scrolls inside the frame. Inside an auto-height parent the body keeps its content height and the
parent grows with it.

```jsx
import { Tab, TabBody, TabFrame, Tabs } from 'react95-tailwind';

<div style={{ width: 420, height: 300 }}>
  <TabFrame scrollbars='drawn'>
    <Tabs value={tab} onChange={setTab}>
      <Tab value='one'>One</Tab>
      <Tab value='two'>Two</Tab>
    </Tabs>
    <TabBody>
      <p>Short content.</p>
    </TabBody>
  </TabFrame>
</div>
```

It also fits a `Window` whose content area is a flex column, resizing with the window. The frame
can be given `className`, `style`, `as` and a ref, and passes other HTML attributes to its root
element.

- `scrollbars?: 'native' | 'drawn'` — default `'native'`, like `ScrollView`. `'native'` keeps the
  browser scrollbar on the inner scroll region (styled with the Win95 scrollbar CSS where
  supported); `'drawn'` renders the library's `Scrollbars` overlay where the browser has no
  styled native bars (Firefox).
- `TabFrame` and `TabFrameProps` are exported from the package root.
- Standalone `Tabs` and `TabBody` are unchanged: outside a `TabFrame` they render exactly as
  before, without the frame-plus-inner-scroll structure.

## Flex

`Flex` is an additive layout component (not part of `react95@4.0.0`) ported from the portfolio's
`Flex`. It renders a flex container with the portfolio's defaults, which differ from CSS: `align`
and `alignContent` default to `flex-start` rather than `stretch` / `normal`.

```jsx
import { Flex } from 'react95-tailwind';

<Flex direction='column' gap={8} padding='4px 8px' grow>
  <span>Sidebar</span>
  <span>Content</span>
</Flex>
```

Public API:

- `as?: ElementType` — default `'div'`.
- `direction?: 'row' | 'column'` — default `'row'`.
- `wrap?: 'wrap' | 'nowrap'` — default `'nowrap'`.
- `justify?: 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around'` — default
  `'flex-start'`.
- `align?: 'flex-start' | 'flex-end' | 'center' | 'baseline' | 'stretch'` — default `'flex-start'`.
- `alignContent?: 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'stretch'`
  — default `'flex-start'`.
- `gap?: string | number` — default `0`. A number is px; a string is passed through unchanged.
- `grow?: boolean` — default `false`. `true` applies `flex: 1 1 0%` plus `min-width: 0;
  min-height: 0`, so the item takes free space and may shrink below its content on either axis.
- `padding?: string | number` — default `0`. A number is px; a string is passed through unchanged.

A number for `gap` or `padding` is px, and strings like `'0 var(--space-8) 0'` pass through as
written, so the [Spacing](#spacing) custom properties work there. `gap` and `padding` are applied as
inline style only when passed, so `className` spacing utilities are not clobbered.

Deliberately outside the props — use `className` or `style`: `inline-flex`, `flex: 1 1 auto`
basis, `flex: none` / `shrink: 0`, `order`, `align-self`, margin, sizing, position, overflow and
responsive overrides. `Flex` and `FlexProps` are exported from the package root.

## VisuallyHidden

`VisuallyHidden` is an additive component (not part of `react95@4.0.0`) that renders text for
assistive technology while hiding it visually. It uses Tailwind's `sr-only` utility and removes
nothing from the accessibility tree.

```jsx
import { VisuallyHidden } from 'react95-tailwind';

<VisuallyHidden>Settings</VisuallyHidden>

<table>
  <VisuallyHidden as='caption'>Files</VisuallyHidden>
  {/* rows */}
</table>
```

`as` defaults to `'span'`; use `as='caption'` inside a table because `sr-only` is absolutely
positioned 1x1 and stays out of table layout flow. It is also the way to give an icon-only control
an accessible name:

```jsx
<button type='button'>
  <CloseIcon aria-hidden='true' />
  <VisuallyHidden>Close window</VisuallyHidden>
</button>
```

- `as?: ElementType` — default `'span'`.
- Accepts `className`, `style`, other HTML attributes and a ref.
- `VisuallyHidden` and `VisuallyHiddenProps` are exported from the package root.

## Spacing

Six theme-independent custom properties are shipped on `:root` in both `styles.css` and the
all-in-one `index.css` (they are not part of the generated theme files):

| Property | Value |
| --- | --- |
| `--space-4` | `4px` |
| `--space-8` | `8px` |
| `--space-12` | `12px` |
| `--space-16` | `16px` |
| `--space-20` | `20px` |
| `--space-24` | `24px` |

Use them in your own CSS, like `gap: var(--space-8)`, or pass them as `Flex` `gap` / `padding`
strings, like `padding='0 var(--space-8) 0'`. Because they are theme-independent, they keep their
values in every theme and inside any `data-theme` scope.

## Theming

The library ships **60 named themes** (`original`, `candy`, `blue`, `windows1`, `monochrome`, ...).
There are three ways to set a theme:

1. **Name or object on `ThemeProvider`** — `<ThemeProvider theme='candy'>` or a full `Theme` object.
2. **`useTheme()` at runtime** — returns `{ theme, setTheme }`. `theme` is the resolved `Theme` with
   literal colour values (`'rgb(198, 198, 198)'`, not `var(...)`), so JS can read them. `setTheme`
   takes a name or an object and applies it immediately, and holds until the `theme` prop next
   changes; the `theme` prop wins whenever it changes.
3. **`data-theme` on your own element** — e.g. on `<html>`. This is a document-wide theme also for
   the first paint, which `ThemeProvider` never does: it never writes `<html>`.

`ThemeProvider` renders one layout-transparent element (`display: contents`) carrying `data-theme`,
so a nested provider themes only its own subtree. A custom `Theme` object is applied as inline
`--t-*` variables on that element and must be memoised, because the prop is compared by identity.
Outside a provider `useTheme()` is safe and returns `original` with a no-op setter; an unknown name
falls back to `original`.

```jsx
import { useMemo } from 'react';
import { ThemeProvider, useTheme, type Theme } from 'react95-tailwind';

const Palette = () => {
  const { theme, setTheme } = useTheme();
  // A custom object must be memoised: the provider compares the prop by identity.
  const custom: Theme = useMemo(
    () => ({ ...theme, name: 'sunset', material: '#f4a261' }),
    [theme]
  );

  return (
    <>
      <button onClick={() => setTheme('candy')}>Candy</button>
      <button onClick={() => setTheme(custom)}>Sunset</button>
    </>
  );
};

export default () => (
  <ThemeProvider theme='original'>
    <Palette />
  </ThemeProvider>
);
```

Each theme is also shipped as a CSS file, `react95-tailwind/themes/<name>.css`; the default
`original` is already in `react95-tailwind/styles.css`. Theme CSS is optional and per file, not
a JavaScript module: `ThemeName` is the union of all 60 names, and `Theme` carries `name` plus 30 colour fields
(`material`, `canvas`, `anchor`, `canvasText`, `headerBackground`, ... — see `src/types.ts`).

Theme names resolve synchronously with no flash, so `ThemeProvider` carries the complete 60-theme
table in its JavaScript (measured at about 8.8 kB gzipped in an esbuild bundle with React
external). A Button-only import contains no theme data and none of `DatePicker`, `TreeView`,
`MessageBox`, `Scrollbars` or `@ui-sdk/core`; CI checks that.

## Server rendering

The provider's scope element and its `data-theme` are part of the server markup, so hydration does
not flash or mismatch; the provider writes no DOM on mount. `Scrollbars` renders nothing on the
server and first client render and chooses its mode in an effect after mount, so hydration matches.
Set `data-theme` on `<html>` yourself for a document-wide first paint.

## Styling and reset behaviour

The styling model is Tailwind CSS v4 utilities and CSS custom properties, compiled into
the shipped CSS. Consumers do **not** install Tailwind, PostCSS or any config.

The shipped stylesheet contains Tailwind's preflight in the `base` layer plus a
`box-sizing: border-box` restatement in `base`; component rules come after it, utilities last.
Because `base` is a real CSS layer, any unlayered consumer CSS wins over it. `styleReset` is
exported as a plain string (the reference library's element reset, already wrapped in
`@layer base { ... }`); it is no longer a `createGlobalStyle` fragment, and passing it to
`createGlobalStyle` is not supported.

## Fonts and licences

`styles.css` sets `body { font-family: 'ms_sans_serif', sans-serif }` and contains no font
data. Import the optional `react95-tailwind/fonts.css` to publish MS Sans Serif as real
`.woff2` files under `react95-tailwind/fonts/` (weights 400 and bold, `font-display: swap`);
browsers fetch them lazily only when the family is used. Skip it to supply your own font.

The all-in-one sheet `dist/index.css` from 1.0.0 still embeds the same two WOFF2 faces as base64
`@font-face` blocks.

- **Font:** the FontStruct fontstruction "MS Sans Serif" by "lou"
  (https://fontstruct.com/fontstructions/show/1384746), licensed CC BY-SA 3.0
  (http://creativecommons.org/licenses/by-sa/3.0/). The original `.ttf` files and their
  `license.txt`/`readme.txt` stay in the repo under `src/assets/fonts/src/` and are not part of the
  npm tarball.
- **Library code:** MIT (`LICENSE`, Copyright (c) 2019 Artur Bień).

## Migrating from react95@4

The components carry over, renamed or not. Import from the package root, import
`react95-tailwind/styles.css` once (plus `themes/<name>.css` for non-default themes and
`fonts.css` if you want the bundled font; the 1.0.0 import path `dist/index.css` still works
unchanged), and drop the
old styled component runtime: `StyledButton` is a plain alias of `Button`, so there is no
`.extend`, `.attrs` or `.withComponent` — `className` is the composition path. The legacy names
below are root-reachable deprecated shims:

| Deprecated | Use |
| --- | --- |
| `Bar` | `Handle` |
| `Cutout` | `ScrollView` |
| `Desktop` | `Monitor` |
| `Divider` | `Separator` |
| `Fieldset` | `GroupBox` |
| `List` | `MenuList` |
| `ListItem` | `MenuListItem` |
| `NumberField` | `NumberInput` |
| `Panel` | `Frame` |
| `Progress` | `ProgressBar` |
| `TextField` | `TextInput` |
| `Tree` | `TreeView` |

See `docs/Migration.stories.mdx` for the full guide.

## Development

Local scripts: `npm run build`, `npm test`, `npm run lint`, `npm run typescript`,
`npm run storybook`, `npm run build-storybook`, `npm run size`, and the checks `npm run check:api`,
`npm run check:package`, `npm run check:consumer`, `npm run check:migration`,
`npm run check:themes`, `npm run check:theme`, `npm run check:tabs`, `npm run check:layout`, `npm run check:table`, `npm run check:visual`,
`npm run check:visual:self-test`, `npm run check:publint`, `npm run check:attw`,
`npm run check:tree-shaking`, plus `npm run themes`.

Task breakdown and plans: [`tasks/overview.md`](tasks/overview.md).

## Licence

Library code: MIT, see [`LICENSE`](LICENSE). The bundled MS Sans Serif font is CC BY-SA 3.0 (see
above).
