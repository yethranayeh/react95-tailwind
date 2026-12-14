import React from 'react';
import { Anchor } from './Anchor';

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      padding: '5rem',
      background: 'var(--t-material)'
    }}
  >
    {children}
  </div>
);

export default {
  title: 'Typography/Anchor',
  component: Anchor,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <h1>
      Everybody likes{' '}
      <Anchor href='https://expensive.toys' target='_blank'>
        https://expensive.toys
      </Anchor>
    </h1>
  );
}

Default.story = {
  name: 'default'
};
