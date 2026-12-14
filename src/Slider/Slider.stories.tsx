import React from 'react';
import { Slider, SliderOnChangeHandler } from './index';

const rowStyle: React.CSSProperties = {
  display: 'flex'
};

const colStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-around'
};

// The old decorator's wrapper, kept as inline style props instead of a styled
// wrapper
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
  title: 'Controls/Slider',
  component: Slider,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  const [state, setState] = React.useState(0);

  const onChange: SliderOnChangeHandler = newValue => setState(newValue);

  return (
    <div style={rowStyle}>
      <div style={{ ...colStyle, marginRight: '5rem' }}>
        <Slider size='300px' defaultValue={30} />
        <br />
        <Slider
          disabled
          size='300px'
          min={0}
          max={6}
          step={1.5}
          defaultValue={0}
          marks={[
            { value: 0, label: '0°C' },
            { value: 2, label: '2°C' },
            { value: 4, label: '4°C' },
            { value: 6, label: '6°C' }
          ]}
        />
        <br />
        <Slider
          size='300px'
          min={0}
          max={6}
          step={1}
          value={state}
          onChange={onChange}
          marks={[
            { value: 0, label: '0°C' },
            { value: 2, label: '2°C' },
            { value: 4, label: '4°C' },
            { value: 6, label: '6°C' }
          ]}
        />
        <br />
        <Slider
          size='300px'
          min={1.35}
          max={6}
          step={null}
          marks={[
            { value: 1.35, label: '1.35°C' },
            { value: 2.75, label: '2.75°C' },
            { value: 6, label: '6°C' }
          ]}
        />
        <br />
      </div>
      <div style={colStyle}>
        <div>
          <Slider
            size='300px'
            min={0}
            max={6}
            step={1}
            defaultValue={0}
            marks={[
              { value: 0, label: '0°C' },
              { value: 2, label: '2°C' },
              { value: 4, label: '4°C' },
              { value: 6, label: '6°C' }
            ]}
            orientation='vertical'
          />
        </div>
      </div>
    </div>
  );
}

Default.story = {
  name: 'default'
};

export function Flat() {
  return (
    <div id='cutout' style={{ width: 400 }}>
      <div
        style={{
          background: 'var(--t-canvas)',
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}
      >
        <p style={{ marginBottom: '2rem' }}>
          When you want to add input field on a light background (like
          scrollable content), just use the flat variant:
        </p>
        <Slider
          variant='flat'
          size='300px'
          min={0}
          max={6}
          step={1}
          defaultValue={0}
          marks={[
            { value: 0, label: '0°C' },
            { value: 6, label: '6°C' }
          ]}
          style={{ marginBottom: '2rem' }}
        />
        <Slider
          disabled
          variant='flat'
          size='300px'
          min={0}
          max={6}
          step={1}
          defaultValue={0}
          marks={[
            { value: 0, label: '0°C' },
            { value: 6, label: '6°C' }
          ]}
          style={{ marginBottom: '2rem' }}
        />
      </div>
    </div>
  );
}

Flat.story = {
  name: 'flat'
};
