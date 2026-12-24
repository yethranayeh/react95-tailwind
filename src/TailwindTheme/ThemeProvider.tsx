import React, { createContext, useCallback, useContext, useState } from 'react';
import type { Theme } from '../types';
import { themes } from './themes';
import { original } from './themes/original';
import type { ThemeName } from './themes';

type ThemeInput = ThemeName | Theme;

type ThemeScope = {
  theme: Theme;
  setTheme: (next: ThemeInput) => void;
};

const ThemeContext = createContext<ThemeScope>({
  theme: original,
  setTheme: () => {}
});

export const useTheme = (): ThemeScope => useContext(ThemeContext);

/** Same conversion as `src/TailwindTheme/generate-themes.mjs`. */
const toCustomProperty = (key: string) =>
  `--t-${key.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`)}`;

const resolveTheme = (input: ThemeInput): Theme =>
  typeof input === 'string' ? (themes[input] ?? original) : input;

const toCssVariables = (theme: Theme): React.CSSProperties => {
  const variables: Record<string, string> = {};

  Object.entries(theme).forEach(([key, value]) => {
    variables[toCustomProperty(key)] = value;
  });

  // Custom properties are not part of the CSSProperties type.
  return variables as React.CSSProperties;
};

/**
 * Themes the subtree it renders.
 *
 * The `theme` prop is the initial theme and wins whenever it changes; the
 * change is picked up by identity during render, not in an effect. `setTheme`
 * changes the theme immediately and keeps it until the next change of the
 * `theme` prop. Pass a stable (memoised) object when the theme is a custom
 * `Theme` object, otherwise every render counts as a new prop value.
 */
export function ThemeProvider({
  children,
  theme: themeProp = 'original'
}: {
  children: React.ReactNode;
  theme?: ThemeInput;
}) {
  const [state, setState] = useState<{ input: ThemeInput; prop: ThemeInput }>({
    input: themeProp,
    prop: themeProp
  });

  // Adjust during render so the rendered subtree already sees the new prop.
  // `activeInput` keeps the current pass consistent before React re-renders.
  if (state.prop !== themeProp) {
    setState({ input: themeProp, prop: themeProp });
  }

  const activeInput = state.prop === themeProp ? state.input : themeProp;
  const resolved = resolveTheme(activeInput);
  const cssVariables =
    typeof activeInput === 'string' ? {} : toCssVariables(activeInput);

  const setTheme = useCallback((next: ThemeInput) => {
    setState((previous) => ({ input: next, prop: previous.prop }));
  }, []);

  return (
    <ThemeContext.Provider value={{ theme: resolved, setTheme }}>
      <div
        data-theme={resolved.name}
        style={{ display: 'contents', ...cssVariables }}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
