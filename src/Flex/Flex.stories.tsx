import React from 'react';
import { Flex } from './Flex';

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

const Box = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      padding: '4px 8px',
      background: 'var(--t-material)',
      color: 'var(--t-material-text)',
      border: '2px solid var(--t-border-dark)'
    }}
  >
    {children}
  </div>
);

export default {
  title: 'Layout/Flex',
  component: Flex,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <Flex gap={8} padding={12} style={{ background: 'var(--t-canvas)' }}>
      <Box>One</Box>
      <Box>Two</Box>
      <Box>Three</Box>
    </Flex>
  );
}

Default.story = {
  name: 'default'
};

export function Column() {
  return (
    <Flex direction='column' gap='var(--space-8)'>
      <Box>Top</Box>
      <Box>Middle</Box>
      <Box>Bottom</Box>
    </Flex>
  );
}

Column.story = {
  name: 'column'
};

export function Wrap() {
  return (
    <Flex wrap='wrap' gap={8} style={{ width: 260 }}>
      {Array.from({ length: 8 }, (_, index) => (
        <Box key={index}>Item {index + 1}</Box>
      ))}
    </Flex>
  );
}

Wrap.story = {
  name: 'wrap'
};

export function Grow() {
  return (
    <Flex
      gap={8}
      padding={8}
      style={{ width: 320, background: 'var(--t-canvas)' }}
    >
      <Box>Fixed</Box>
      <Flex grow className='overflow-hidden'>
        <div
          style={{
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}
        >
          A very long line of content that shrinks below its natural width
          because this Flex grows with min-width 0.
        </div>
      </Flex>
    </Flex>
  );
}

Grow.story = {
  name: 'grow'
};

export function Alignment() {
  return (
    <Flex direction='column' gap={12}>
      <Flex
        justify='space-between'
        align='center'
        padding={8}
        style={{ width: 320, height: 60, background: 'var(--t-canvas)' }}
      >
        <Box>start</Box>
        <Box>center</Box>
        <Box>end</Box>
      </Flex>
      <Flex
        justify='center'
        align='flex-end'
        padding={8}
        style={{ width: 320, height: 60, background: 'var(--t-canvas)' }}
      >
        <Box>centered</Box>
      </Flex>
      <Flex
        wrap='wrap'
        alignContent='space-between'
        gap={4}
        padding={8}
        style={{ width: 180, height: 80, background: 'var(--t-canvas)' }}
      >
        <Box>a</Box>
        <Box>b</Box>
        <Box>c</Box>
        <Box>d</Box>
        <Box>e</Box>
        <Box>f</Box>
      </Flex>
    </Flex>
  );
}

Alignment.story = {
  name: 'alignment'
};
