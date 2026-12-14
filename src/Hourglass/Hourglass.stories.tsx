import React from 'react';
import { Hourglass } from './Hourglass';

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
  title: 'Other/Hourglass',
  component: Hourglass,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return <Hourglass size={32} style={{ margin: 20 }} />;
}

Default.story = {
  name: 'default'
};
