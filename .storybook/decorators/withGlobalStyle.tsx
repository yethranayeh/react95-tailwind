import type { Decorator } from '@storybook/react-vite';
import styleReset from '../../src/common/styleReset';

export const withGlobalStyle: Decorator = Story => (
  <>
    <style>{styleReset}</style>
    <Story />
  </>
);
