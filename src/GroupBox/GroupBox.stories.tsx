import React, { useState } from 'react';
import { Checkbox } from '../Checkbox/Checkbox';
import { Window, WindowContent } from '../Window';
import { GroupBox } from './GroupBox';

// The old decorator class, kept as an inline style prop instead of a styled wrapper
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

const canvasStyle: React.CSSProperties = {
  padding: '1rem',
  background: 'white',
  width: '300px'
};

export default {
  title: 'Controls/GroupBox',
  component: GroupBox,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <Window>
      <WindowContent>
        <GroupBox label='Label here'>
          Some content here
          <span role='img' aria-label='😍'>
            😍
          </span>
        </GroupBox>
        <br />
        <GroupBox label='Disabled' disabled>
          Some content here
          <span role='img' aria-label='😍'>
            😍
          </span>
        </GroupBox>
      </WindowContent>
    </Window>
  );
}

Default.story = {
  name: 'default'
};

export function Flat() {
  return (
    <Window>
      <WindowContent>
        <div style={canvasStyle}>
          <GroupBox variant='flat' label='Label here'>
            Some content here
            <span role='img' aria-label='😍'>
              😍
            </span>
          </GroupBox>
          <br />
          <GroupBox variant='flat' label='Disabled' disabled>
            Some content here
            <span role='img' aria-label='😍'>
              😍
            </span>
          </GroupBox>
        </div>
      </WindowContent>
    </Window>
  );
}

Flat.story = {
  name: 'flat'
};

export function ToggleExample() {
  const [state, setState] = useState(true);
  return (
    <Window>
      <WindowContent>
        <GroupBox
          disabled={state}
          label={
            <Checkbox
              style={{ margin: 0 }}
              label='Enable'
              checked={!state}
              onChange={() => setState(!state)}
            />
          }
        >
          Some content here
          <span role='img' aria-label='emoji in love'>
            😍
          </span>
        </GroupBox>
      </WindowContent>
    </Window>
  );
}

ToggleExample.story = {
  name: 'toggle example'
};
