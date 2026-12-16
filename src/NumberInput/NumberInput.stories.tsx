import React from 'react';
import { ScrollView } from '../ScrollView';
import { NumberInput } from './NumberInput';

// The old decorator's wrapper and its `#cutout` rule, kept as inline style props
const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <div
    className='number-input-wrapper'
    style={{
      background: 'var(--t-material)',
      padding: '5rem'
    }}
  >
    <style>{`
      .number-input-wrapper > * {
        margin-bottom: 1rem;
      }
      #cutout > div > * {
        margin-bottom: 1rem;
      }
    `}</style>
    {children}
  </div>
);

const cutoutStyle: React.CSSProperties = {
  padding: '2rem',
  width: 300,
  background: 'var(--t-canvas)'
};

export default {
  title: 'Controls/NumberInput',
  component: NumberInput,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <>
      <NumberInput defaultValue={3} step={1.5} min={1.5} max={9} width={130} />
      <br />
      <NumberInput defaultValue={1995} width={130} />
      <br />
      <NumberInput disabled defaultValue={2020} width={130} />
    </>
  );
}

Default.story = {
  name: 'default'
};

export function Flat() {
  return (
    <ScrollView id='cutout' style={cutoutStyle}>
      <p>
        When you want to use NumberInput on a light background (like scrollable
        content), just use the flat variant:
      </p>
      <NumberInput
        variant='flat'
        defaultValue={1.5}
        min={0}
        max={9}
        width='130px'
      />
      <br />
      <NumberInput variant='flat' defaultValue={1995} width='130px' />
      <br />
      <NumberInput variant='flat' disabled defaultValue={2020} width='130px' />
    </ScrollView>
  );
}

Flat.story = {
  name: 'flat'
};
