import React from 'react';
import { Button } from '../Button';
import { Frame } from '../Frame';
import { Window } from './Window';
import { WindowContent } from './WindowContent';
import { WindowHeader } from './WindowHeader';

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

// The old decorator class, kept as inline style props instead of a styled wrapper
const titleStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between'
};

const closeIconStyle: React.CSSProperties = {
  display: 'inline-block',
  width: 16,
  height: 16,
  marginLeft: -1,
  marginTop: -1,
  transform: 'rotateZ(45deg)',
  position: 'relative'
};

const closeIconBarStyle: React.CSSProperties = {
  position: 'absolute',
  background: 'var(--t-material-text)'
};

const windowStyle: React.CSSProperties = { width: 400, minHeight: 200 };

const footerStyle: React.CSSProperties = {
  display: 'block',
  margin: '0.25rem',
  height: 31,
  lineHeight: '31px',
  paddingLeft: '0.25rem'
};

// The Toolbar that used to hold this strip is not ported yet (R95-12 owns it),
// so the menu row is a `button` frame reproducing the old flex/padding.
const menuStripStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: 4
};

export default {
  title: 'Environment/Window',
  component: Window,
  subcomponents: { WindowHeader, WindowContent },
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <>
      <Window resizable style={windowStyle}>
        <WindowHeader style={titleStyle}>
          <span>react95.exe</span>
          <Button>
            <span style={closeIconStyle}>
              <span
                style={{
                  ...closeIconBarStyle,
                  height: '100%',
                  width: 3,
                  left: '50%',
                  transform: 'translateX(-50%)'
                }}
              />
              <span
                style={{
                  ...closeIconBarStyle,
                  height: 3,
                  width: '100%',
                  left: 0,
                  top: '50%',
                  transform: 'translateY(-50%)'
                }}
              />
            </span>
          </Button>
        </WindowHeader>
        <Frame variant='button' style={menuStripStyle}>
          <Button variant='menu' size='sm'>
            File
          </Button>
          <Button variant='menu' size='sm'>
            Edit
          </Button>
          <Button variant='menu' size='sm' disabled>
            Save
          </Button>
        </Frame>
        <WindowContent>
          <p>
            When you set &quot;resizable&quot; prop, there will be drag handle
            in the bottom right corner (but resizing itself must be handled by
            you tho!)
          </p>
        </WindowContent>
        <Frame variant='well' style={footerStyle}>
          Put some useful information here
        </Frame>
      </Window>

      <Window style={{ ...windowStyle, margin: '2rem' }}>
        <WindowHeader active={false} style={titleStyle}>
          <span>not-active.exe</span>
          <Button>
            <span style={closeIconStyle}>
              <span
                style={{
                  ...closeIconBarStyle,
                  height: '100%',
                  width: 3,
                  left: '50%',
                  transform: 'translateX(-50%)'
                }}
              />
              <span
                style={{
                  ...closeIconBarStyle,
                  height: 3,
                  width: '100%',
                  left: 0,
                  top: '50%',
                  transform: 'translateY(-50%)'
                }}
              />
            </span>
          </Button>
        </WindowHeader>
        <WindowContent>I am not active</WindowContent>
      </Window>
    </>
  );
}

Default.story = {
  name: 'default'
};
