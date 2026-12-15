import React from 'react';
import { ScrollView } from '../ScrollView';
import { ColorInput } from './ColorInput';

// The old decorator's wrapper and its `#cutout` rule, kept as inline style props
const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <div
    className='color-input-wrapper'
    style={{
      background: 'var(--t-material)',
      padding: '5rem'
    }}
  >
    <style>{`
      .color-input-wrapper > span {
        margin-left: 1rem;
        margin-right: 0.5rem;
      }
      .content {
        padding: 1rem;
      }
      .content > div {
        margin: 1rem 0;
      }
      .content > div > span {
        margin-right: 0.5rem;
      }
    `}</style>
    {children}
  </div>
);

const cutoutStyle: React.CSSProperties = {
  background: 'var(--t-canvas)',
  display: 'inline-block'
};

export default {
  title: 'Controls/ColorInput',
  component: ColorInput,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <>
      <span>enabled: </span>
      <ColorInput defaultValue='#00f' />
      <span>disabled: </span>
      <ColorInput disabled defaultValue='#00f' />
    </>
  );
}

Default.story = {
  name: 'default'
};

export function Flat() {
  return (
    <ScrollView id='cutout' style={cutoutStyle}>
      <div className='content'>
        <div>
          <span>enabled: </span>
          <ColorInput variant='flat' defaultValue='#00f' />
        </div>
        <div>
          <span>disabled: </span>
          <ColorInput variant='flat' disabled defaultValue='#00f' />
        </div>
      </div>
    </ScrollView>
  );
}

Flat.story = {
  name: 'flat'
};
