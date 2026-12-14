import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: [
    '../src/Frame/Frame.stories.tsx',
    '../src/Button/Button.stories.tsx',
    '../src/Anchor/Anchor.stories.tsx',
    '../src/Separator/Separator.stories.tsx',
    '../src/Handle/Handle.stories.tsx',
    '../src/Avatar/Avatar.stories.tsx',
    '../src/Monitor/Monitor.stories.tsx',
    '../src/Hourglass/Hourglass.stories.tsx',
    '../src/Toolbar/Toolbar.stories.tsx',
    '../src/AppBar/AppBar.stories.tsx',
    '../src/ScrollView/ScrollView.stories.tsx',
    '../src/Table/Table.stories.tsx'
  ],
  framework: { name: '@storybook/react-vite', options: {} }
};

export default config;
