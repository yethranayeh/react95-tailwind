import React from 'react';
import { Button } from '../Button';
import { Tooltip } from './index';

// The old decorator's wrapper, kept as inline style props instead of a styled
// wrapper
const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      padding: '5rem',
      background: 'var(--t-desktop-background)'
    }}
  >
    {children}
  </div>
);

export default {
  title: 'Controls/Tooltip',
  component: Tooltip,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <Tooltip text='I see you! 🤷‍' enterDelay={100} leaveDelay={500}>
      <Button>Hover me</Button>
    </Tooltip>
  );
}

Default.story = {
  name: 'default'
};
