import React from 'react';
import { Button } from '../Button';
import { TextInput } from '../TextInput';
import { Toolbar } from './Toolbar';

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
  title: 'Layout/Toolbar',
  component: Toolbar,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <Toolbar aria-label='Formatting'>
      <Button variant='thin'>Bold</Button>
      <Button variant='thin'>Italic</Button>
      <Button variant='thin' disabled>
        Underline
      </Button>
      <TextInput placeholder='Search...' width={150} />
    </Toolbar>
  );
}

Default.story = {
  name: 'default'
};

export function NoPadding() {
  return (
    <Toolbar noPadding aria-label='Window actions'>
      <Button variant='thin'>Upload</Button>
      <Button variant='thin'>Save</Button>
      <Button variant='thin'>Share</Button>
    </Toolbar>
  );
}

NoPadding.story = {
  name: 'no padding'
};
