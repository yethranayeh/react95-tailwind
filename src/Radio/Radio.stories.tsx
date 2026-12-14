import React, { useState } from 'react';
import { GroupBox } from '../GroupBox';
import { Window, WindowContent } from '../Window';
import { Radio } from './Radio';

// The old decorator's wrapper and its `#cutout` rule, kept as inline style props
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

const cutoutStyle: React.CSSProperties = {
  padding: '1rem',
  width: 300,
  background: 'var(--t-canvas)',
  color: 'var(--t-material-text)'
};

const cutoutParagraphStyle: React.CSSProperties = {
  marginBottom: '2rem'
};

export default {
  title: 'Controls/Radio',
  component: Radio,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  const [state, setState] = useState('Pear');
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setState(e.target.value);

  return (
    <Window>
      <WindowContent>
        <GroupBox label='Fruits'>
          <Radio
            checked={state === 'Pear'}
            onChange={handleChange}
            value='Pear'
            label='🍐 Pear'
            name='fruits'
          />
          <br />
          <Radio
            checked={state === 'Orange'}
            onChange={handleChange}
            value='Orange'
            label='🍊 Orange'
            name='fruits'
          />
          <br />
          <Radio
            checked={state === 'Kiwi'}
            onChange={handleChange}
            value='Kiwi'
            label='🥝 Kiwi'
            name='fruits'
          />
          <br />
          <Radio
            checked={state === 'Grape'}
            onChange={handleChange}
            value='Grape'
            label='🍇 Grape'
            name='fruits'
            disabled
          />
        </GroupBox>
      </WindowContent>
    </Window>
  );
}

Default.story = {
  name: 'default'
};

export function Flat() {
  const [state, setState] = useState('Pear');
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setState(e.target.value);

  return (
    <Window>
      <WindowContent>
        <div id='cutout' style={cutoutStyle}>
          <p style={cutoutParagraphStyle}>
            When you want to use radio buttons on a light background (like
            scrollable content), just use the flat variant:
          </p>

          <GroupBox variant='flat' label='Fruits'>
            <Radio
              variant='flat'
              checked={state === 'Pear'}
              onChange={handleChange}
              value='Pear'
              label='🍐 Pear'
              name='fruits'
            />
            <br />
            <Radio
              variant='flat'
              checked={state === 'Orange'}
              onChange={handleChange}
              value='Orange'
              label='🍊 Orange'
              name='fruits'
            />
            <br />
            <Radio
              variant='flat'
              checked={state === 'Kiwi'}
              onChange={handleChange}
              value='Kiwi'
              label='🥝 Kiwi'
              name='fruits'
            />
            <br />
            <Radio
              variant='flat'
              checked={state === 'Grape'}
              onChange={handleChange}
              value='Grape'
              label='🍇 Grape'
              name='fruits'
              disabled
            />
          </GroupBox>
        </div>
      </WindowContent>
    </Window>
  );
}

Flat.story = {
  name: 'flat'
};
