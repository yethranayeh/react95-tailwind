import React from 'react';
import { Button } from '../Button';
import { Handle } from './Handle';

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
  title: 'Controls/Handle',
  component: Handle,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px',
        background: 'var(--t-material)'
      }}
    >
      <Handle size={35} />
      <Button variant='menu'>Edit</Button>
      <Button variant='menu' disabled>
        Save
      </Button>
      <Handle size={35} />
    </div>
  );
}

Default.story = {
  name: 'default'
};
