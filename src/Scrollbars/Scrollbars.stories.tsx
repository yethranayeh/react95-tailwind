import React, { useRef } from 'react';
import { ScrollView } from '../ScrollView';
import { TextInput } from '../TextInput';
import { Window, WindowContent } from '../Window';
import { Scrollbars } from './Scrollbars';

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

const longLine =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Maecenas sollicitudin, ante vel porttitor posuere, tellus nisi interdum ipsum, non bibendum ante risus ut purus. Curabitur vel posuere odio. Vivamus rutrum, nunc et ullamcorper sagittis, tellus ligula maximus quam, id dapibus sapien metus lobortis diam.';

const longText = Array.from(
  { length: 10 },
  (_, i) => `${i + 1}. ${longLine}`
).join('\n');

const wideLines = (count: number) =>
  Array.from({ length: count }, (_, i) => (
    <p key={i} style={{ width: 400 }}>
      {i + 1}. {longLine}
    </p>
  ));

const wideWords = Array.from(
  { length: 10 },
  (_, i) => <p key={i}>overflowing line number {i + 1} stretches far to the right edge of the box and beyond it</p>
);

const cutoutStyle: React.CSSProperties = {
  padding: '1rem',
  width: 400,
  background: 'var(--t-canvas)'
};

// The Scrollbars overlay is absolutely positioned against its nearest
// positioned ancestor, so that ancestor's padding box must match the target's
// border box. This wrapper has no padding or border, and the target fills it
// at 100% x 100%.
const plainWrapperStyle: React.CSSProperties = {
  position: 'relative',
  width: 300,
  height: 200
};

const plainTargetStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  overflow: 'auto',
  padding: 8
};

export default {
  title: 'Layout/Scrollbars',
  component: Scrollbars,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function ScrollViewDrawn() {
  return (
    <Window>
      <WindowContent>
        <ScrollView scrollbars='drawn' style={{ width: 300, height: 200 }}>
          <div>
            <p style={{ width: 400 }}>
              React95 is the best UI library ever created
            </p>
            {wideLines(8)}
          </div>
        </ScrollView>
      </WindowContent>
    </Window>
  );
}

ScrollViewDrawn.story = {
  name: 'ScrollView drawn'
};

export function PlainDiv() {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div style={plainWrapperStyle}>
      <div ref={ref} style={plainTargetStyle}>
        {wideLines(14)}
      </div>
      <Scrollbars target={ref} />
    </div>
  );
}

PlainDiv.story = {
  name: 'plain div'
};

export function MultilineTextInput() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ width: 400 }}>
        <TextInput
          multiline
          scrollbars='drawn'
          rows={6}
          defaultValue={longText}
          fullWidth
        />
      </div>
      <div style={cutoutStyle}>
        <TextInput
          multiline
          variant='flat'
          scrollbars='drawn'
          rows={6}
          defaultValue={longText}
          fullWidth
        />
      </div>
    </div>
  );
}

MultilineTextInput.story = {
  name: 'multiline TextInput'
};

export function BothDirections() {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div
      style={{
        position: 'relative',
        width: 300,
        height: 180
      }}
    >
      <div
        ref={ref}
        style={{
          width: '100%',
          height: '100%',
          overflow: 'auto',
          padding: 8
        }}
      >
        {wideLines(12)}
        {wideWords}
      </div>
      <Scrollbars target={ref} />
    </div>
  );
}

BothDirections.story = {
  name: 'both directions'
};
