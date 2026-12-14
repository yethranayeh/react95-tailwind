import type { Decorator } from '@storybook/react-vite';
import { useGlobals } from 'storybook/preview-api';

import { ThemeProvider as React95ThemeProvider } from '../../src/TailwindTheme/ThemeProvider';
import { themes } from '../../src/TailwindTheme/themes';

export const withThemesProvider: Decorator = Story => {
  const [globals] = useGlobals();
  const requested = globals.theme;
  const theme =
    typeof requested === 'string' && requested in themes ? requested : 'original';

  return (
    <React95ThemeProvider theme={theme}>
      <Story />
    </React95ThemeProvider>
  );
};
