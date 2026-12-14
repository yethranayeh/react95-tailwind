import type { Decorator, Preview } from '@storybook/react-vite';
import '../src/global.css';
import { withGlobalStyle } from './decorators/withGlobalStyle';
import { withThemesProvider } from './theme-picker/ThemeProvider';

const preview: Preview = {
  decorators: [withGlobalStyle, withThemesProvider] as Decorator[],
  initialGlobals: { theme: 'original' },
  parameters: {
    layout: 'fullscreen',
    options: {
      storySort: {
        order: [
          'Docs',
          [
            'Welcome to React95',
            'Getting Started',
            'Contributing',
            'Submit your Project'
          ],
          'Controls',
          'Environment',
          'Layout',
          'Typography',
          'Other'
        ]
      }
    }
  }
};

export default preview;
