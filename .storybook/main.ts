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
    '../src/Checkbox/Checkbox.stories.tsx',
    '../src/GroupBox/GroupBox.stories.tsx',
    '../src/MenuList/MenuList.stories.tsx',
    '../src/Radio/Radio.stories.tsx',
    '../src/Select/Select.stories.tsx',
    '../src/Slider/Slider.stories.tsx',
    '../src/Tabs/Tabs.stories.tsx',
    '../src/TextInput/TextInput.stories.tsx',
    '../src/NumberInput/NumberInput.stories.tsx',
    '../src/ColorInput/ColorInput.stories.tsx',
    '../src/DatePicker/DatePicker.stories.tsx',
    '../src/Tooltip/Tooltip.stories.tsx',
    '../src/TreeView/TreeView.stories.tsx',
    '../src/Toolbar/Toolbar.stories.tsx',
    '../src/AppBar/AppBar.stories.tsx',
    '../src/ScrollView/ScrollView.stories.tsx',
    '../src/Scrollbars/Scrollbars.stories.tsx',
    '../src/Table/Table.stories.tsx',
    '../src/Window/Window.stories.tsx',
    '../src/MessageBox/MessageBox.stories.tsx',
    '../src/Counter/Counter.stories.tsx',
    '../src/ProgressBar/ProgressBar.stories.tsx',
    '../src/Flex/Flex.stories.tsx',
    '../src/VisuallyHidden/VisuallyHidden.stories.tsx'
  ],
  framework: { name: '@storybook/react-vite', options: {} }
};

export default config;
