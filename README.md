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

**28 of 28** component families are ported and verified against `react95@4.0.0`. No family is
pending; every component is reachable from the package root.

## Install

`react95-tailwind` 1.0.0 is published on npm. Install it and import both the components and the
stylesheet:

```sh
npm install react95-tailwind
```

```jsx
import { Button, Window } from 'react95-tailwind';
import 'react95-tailwind/dist/index.css';
```

React `>= 19.0.0` is required (peer dependencies `react` and `react-dom`). React 16.8 through 18
are not supported.

From source, for working on the library itself (not the install path for apps): clone, run
`npm install && npm run build && npm pack`, then install the resulting tarball.

The published tarball contains 113 files, 699,785 bytes (699.8 kB) unpacked: `dist/**`,
`LICENSE`, `README.md`, `package.json`.

## Stylesheet

The JavaScript bundles do not import any CSS. Import the stylesheet once, explicitly:

```js
import 'react95-tailwind/dist/index.css';
```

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

import 'react95-tailwind/dist/index.css';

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

There are **no per-theme import paths**. `ThemeName` is the union of all 60 names, and `Theme` carries `name` plus 30 colour fields
(`material`, `canvas`, `anchor`, `canvasText`, `headerBackground`, ... — see `src/types.ts`).

## Server rendering

The provider's scope element and its `data-theme` are part of the server markup, so hydration does
not flash or mismatch; the provider writes no DOM on mount. Set `data-theme` on `<html>` yourself
for a document-wide first paint.

## Styling and reset behaviour

The styling model is Tailwind CSS v4 utilities and CSS custom properties, compiled into
`dist/index.css`. Consumers do **not** install Tailwind, PostCSS or any config.

The shipped stylesheet contains Tailwind's preflight in the `base` layer plus a
`box-sizing: border-box` restatement in `base`; component rules come after it, utilities last.
Because `base` is a real CSS layer, any unlayered consumer CSS wins over it. `styleReset` is
exported as a plain string (the reference library's element reset, already wrapped in
`@layer base { ... }`); it is no longer a `createGlobalStyle` fragment, and passing it to
`createGlobalStyle` is not supported.

## Fonts and licences

`dist/index.css` embeds MS Sans Serif as two base64 WOFF2 `@font-face` blocks, family
`ms_sans_serif`, weights 400 and 700, and sets `body { font-family: 'ms_sans_serif', sans-serif }`.
No separate font files are published.

- **Font:** the FontStruct fontstruction "MS Sans Serif" by "lou"
  (https://fontstruct.com/fontstructions/show/1384746), licensed CC BY-SA 3.0
  (http://creativecommons.org/licenses/by-sa/3.0/). The original `.ttf` files and their
  `license.txt`/`readme.txt` stay in the repo under `src/assets/fonts/src/` and are not part of the
  npm tarball.
- **Library code:** MIT (`LICENSE`, Copyright (c) 2019 Artur Bień).

## Migrating from react95@4

The components carry over, renamed or not. Import from the package root, import
`react95-tailwind/dist/index.css` once, and drop the old styled component runtime: `StyledButton`
is a plain alias of `Button`, so there is no `.extend`, `.attrs` or `.withComponent` — `className`
is the composition path. The legacy names below are root-reachable deprecated shims:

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
`npm run storybook`, `npm run build-storybook`, and the checks `npm run check:api`,
`npm run check:package`, `npm run check:consumer`, `npm run check:migration`,
`npm run check:themes`, `npm run check:theme`, `npm run check:visual`,
`npm run check:visual:self-test`, plus `npm run themes`.

Task breakdown and plans: [`tasks/overview.md`](tasks/overview.md).

## Licence

Library code: MIT, see [`LICENSE`](LICENSE). The bundled MS Sans Serif font is CC BY-SA 3.0 (see
above).
