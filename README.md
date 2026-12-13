<h1 align="center">React95 Tailwind</h1>

<p align="center">
  <a href="https://github.com/yethranayeh/react95-tailwind/actions/workflows/ci.yml"><img src="https://github.com/yethranayeh/react95-tailwind/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/yethranayeh/react95-tailwind/actions/workflows/release.yml"><img src="https://github.com/yethranayeh/react95-tailwind/actions/workflows/release.yml/badge.svg" alt="release status" /></a>
</p>

> [!IMPORTANT]
> This is a **Tailwind CSS migration fork** of the original [React95](https://github.com/react95-io/react95) library.
> It was mainly implemented by **[Jules](https://jules.google.com/)** as a way to test what this autonomous coding agent is capable of.

<p align="center">
  <b>Refreshed</b> Windows95 UI components for your modern React apps. <br /> Rebuilt with Tailwind CSS 🚀</p>

![hero](https://user-images.githubusercontent.com/28541613/81947711-28b05580-9601-11ea-964a-c3a6de998496.png)

## Getting Started

First, install the component library:

```sh
npm install react95-tailwind
```

Import the CSS file, wrap your app with `ThemeProvider`... and you are ready to go! 🚀

```jsx
import React from 'react';
import { MenuList, MenuListItem, Separator, ThemeProvider } from 'react95-tailwind';

// Import the library's CSS
import 'react95-tailwind/dist/index.css';

const App = () => (
  <ThemeProvider theme='original'>
    <MenuList>
      <MenuListItem>🎤 Sing</MenuListItem>
      <MenuListItem>💃🏻 Dance</MenuListItem>
      <Separator />
      <MenuListItem disabled>😴 Sleep</MenuListItem>
    </MenuList>
  </ThemeProvider>
);

export default App;
```

## Theming

The library ships **60 named themes**, and `ThemeProvider` accepts either one of those names or
your own `Theme` object. It renders a single layout-transparent element (`display: contents`)
carrying `data-theme`, so a nested provider themes only its own subtree and no provider ever
writes `<html>`. For a document-wide theme, set `data-theme` on `<html>` yourself — that also
gives the first paint — and the provider's attribute is already in its markup, so SSR survives
hydration without a flash. The `theme` prop wins whenever it changes, `setTheme` applies a name
or an object immediately, and `useTheme()` returns `{ theme, setTheme }` where `theme` is the
resolved `Theme` with literal colour values (`'rgb(198, 198, 198)'`, not `var(--t-material)`) that
JS can read.

```jsx
import React, { useMemo } from 'react';
import { ThemeProvider, useTheme, type Theme } from 'react95-tailwind';

const Palette = () => {
  const { theme, setTheme } = useTheme();
  // Derive a custom theme from the current one, then keep it stable with useMemo:
  // an object rebuilt on every render counts as a new theme.
  const custom: Theme = useMemo(
    () => ({ ...theme, name: 'sunset', material: '#f4a261' }),
    [theme]
  );

  return (
    <div style={{ background: theme.material }}>
      <button onClick={() => setTheme('candy')}>Candy</button>
      <button onClick={() => setTheme(custom)}>Sunset</button>
    </div>
  );
};

export default () => (
  <ThemeProvider theme='original'>
    <Palette />
  </ThemeProvider>
);
```


