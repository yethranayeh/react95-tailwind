import React from 'react';
import { Avatar } from './Avatar';

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      padding: '5rem',
      background: 'var(--t-material)'
    }}
  >
    <style>{`
      #default-avatars > * {
        margin-right: 1rem;
      }
    `}</style>
    {children}
  </div>
);

export default {
  title: 'Other/Avatar',
  component: Avatar,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <div id='default-avatars' style={{ display: 'inline-flex' }}>
      <Avatar size={50} src='https://placekitten.com/100/100' />
      <Avatar noBorder size={50} src='https://placedog.net/100/100' />
      <Avatar size={50} style={{ background: 'palevioletred' }}>
        AK
      </Avatar>
      <Avatar square size={50}>
        <span role='img' aria-label='🚀'>
          🚀
        </span>
      </Avatar>
    </div>
  );
}

Default.story = {
  name: 'default'
};
