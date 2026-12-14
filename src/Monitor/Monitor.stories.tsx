import React from 'react';
import { Monitor } from './Monitor';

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
  title: 'Other/Monitor',
  component: Monitor,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return <Monitor backgroundStyles={{ background: 'blue' }} />;
}

Default.story = {
  name: 'default'
};
