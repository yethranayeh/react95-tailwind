import { ComponentMeta } from '@storybook/react';
import React, { useState } from 'react';
import { Button } from '../Button';
import { Frame } from '../Frame';
import { Counter } from './Counter';

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <div
    className='counter-story-wrapper'
    style={{ padding: '5rem', background: 'var(--t-desktop-background)' }}
  >
    <style>{`
      .counter-wrapper {
        display: flex;
        margin-top: 1rem;
      }
      .counter-wrapper button {
        margin-left: 0.5rem;
        height: 51px;
      }
      .wrapper {
        padding: 1rem;
      }
    `}</style>
    {children}
  </div>
);

export default {
  title: 'Other/Counter',
  component: Counter,
  decorators: [story => <Wrapper>{story()}</Wrapper>]
} as ComponentMeta<typeof Counter>;

export function Default() {
  const [count, setCount] = useState(13);
  const handleClick = () => setCount(count + 1);
  return (
    <Frame className='wrapper'>
      <Counter value={123456789} minLength={11} size='lg' />

      <div className='counter-wrapper'>
        <Counter value={count} minLength={3} />
        <Button onClick={handleClick}>Click!</Button>
      </div>
    </Frame>
  );
}

Default.story = {
  name: 'default'
};
