import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/Frame/Frame.stories.tsx', '../src/Button/Button.stories.tsx'],
  framework: { name: '@storybook/react-vite', options: {} }
};

export default config;
