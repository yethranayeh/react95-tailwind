import React, { useEffect, useRef, useState } from 'react';
import { Checkbox } from '../Checkbox';
import { GroupBox } from '../GroupBox';
import { TextInput } from '../TextInput';
import { Window, WindowContent, WindowHeader } from '../Window';
import { Tab, TabBody, TabFrame, Tabs } from './index';

// The old decorator's wrapper, kept as inline style props instead of a styled
// wrapper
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

export default {
  title: 'Controls/Tabs',
  component: Tabs,
  subcomponents: { Tab, TabBody },
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  const [state, setState] = useState({
    activeTab: 0
  });

  const handleChange = (
    value: number,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    console.log({ value, event });
    setState({ activeTab: value });
  };

  const { activeTab } = state;
  return (
    <Window style={{ width: 350 }}>
      <WindowHeader>store.exe</WindowHeader>
      <WindowContent>
        <Tabs value={activeTab} onChange={handleChange}>
          <Tab value={0}>Shoes</Tab>
          <Tab value={1}>Accesories</Tab>
          <Tab value={2}>Clothing</Tab>
        </Tabs>
        <TabBody style={{ height: 300 }}>
          {activeTab === 0 && (
            <div>
              <GroupBox label='Order:'>
                <div style={{ padding: '0.5em 0 0.5em 0' }}>Amount:</div>
                <TextInput fullWidth defaultValue={0} />
                <br />
                <Checkbox
                  name='shipping'
                  value='fast'
                  label='Fast shipping'
                  onChange={() => null}
                  defaultChecked
                />
              </GroupBox>
            </div>
          )}
          {activeTab === 1 && (
            <div>
              <div>Accesories stuff here</div>
            </div>
          )}
          {activeTab === 2 && (
            <div>
              <div>Clothing stuff here</div>
            </div>
          )}
        </TabBody>
      </WindowContent>
    </Window>
  );
}

Default.story = {
  name: 'default'
};

export function MultiRow() {
  const [state, setState] = useState({
    activeTab: 'Shoes'
  });

  const handleChange = (value: string) => setState({ activeTab: value });

  const { activeTab } = state;
  return (
    <Window style={{ width: 450 }}>
      <WindowHeader>store.exe</WindowHeader>
      <WindowContent>
        <Tabs rows={2} value={activeTab} onChange={handleChange}>
          <Tab value='Shoes'>Shoes</Tab>
          <Tab value='Accesories'>Accesories</Tab>
          <Tab value='Clothing'>Clothing</Tab>
          <Tab value='Cars'>Cars</Tab>
          <Tab value='Electronics'>Electronics</Tab>
          <Tab value='Art'>Art</Tab>
          <Tab value='Perfumes'>Perfumes</Tab>
          <Tab value='Games'>Games</Tab>
          <Tab value='Food'>Food</Tab>
        </Tabs>
        <TabBody style={{ height: 300 }}>
          <p>
            Currently active tab: <mark>{activeTab}</mark>
          </p>
          <br />
          <p>
            Keep in mind that multi row tabs are{' '}
            <a
              href='http://hallofshame.gp.co.at/tabs.htm'
              target='_blank'
              rel='noreferrer'
              style={{ color: 'var(--t-anchor)' }}
            >
              REALLY bad UX
            </a>
            . We&apos;ve added them just because it was a thing back in the day,
            but there are better ways to handle navigation with many options.
          </p>
        </TabBody>
      </WindowContent>
    </Window>
  );
}

MultiRow.story = {
  name: 'multi row'
};

type FrameTab = 'short' | 'tall' | 'scrolling';

const frameWindowStyle = (width: number, height: number): React.CSSProperties => ({
  width,
  height,
  display: 'flex',
  flexDirection: 'column'
});

const frameContentStyle: React.CSSProperties = {
  flex: 1,
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column'
};

const frameStyle: React.CSSProperties = { flex: 1, minHeight: 0 };

const tallParagraphStyle: React.CSSProperties = { margin: '0 0 1rem 0' };

export function TabFrameStory() {
  const [activeTab, setActiveTab] = useState<FrameTab>('short');
  const [size, setSize] = useState({ width: 420, height: 320 });
  const handleRef = useRef<HTMLSpanElement>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    const handle = handleRef.current;
    if (handle === null) return;
    const onPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (drag === null) return;
      setSize({
        width: Math.max(260, drag.width + event.clientX - drag.startX),
        height: Math.max(220, drag.height + event.clientY - drag.startY)
      });
    };
    const onPointerUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
    const onPointerDown = (event: PointerEvent) => {
      event.preventDefault();
      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        width: size.width,
        height: size.height
      };
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    };
    handle.addEventListener('pointerdown', onPointerDown);
    return () => {
      handle.removeEventListener('pointerdown', onPointerDown);
    };
  }, [size.width, size.height]);

  return (
    <Window resizable resizeRef={handleRef} style={frameWindowStyle(size.width, size.height)}>
      <WindowHeader>tabs.exe</WindowHeader>
      <WindowContent style={frameContentStyle}>
        <TabFrame scrollbars='drawn' style={frameStyle}>
          <Tabs value={activeTab} onChange={(value: FrameTab) => setActiveTab(value)}>
            <Tab value='short'>Short</Tab>
            <Tab value='tall'>Tall</Tab>
            <Tab value='scrolling'>Scrolling</Tab>
          </Tabs>
          <TabBody>
            {activeTab === 'short' && <p>Short content.</p>}
            {activeTab === 'tall' && (
              <div>
                {Array.from({ length: 12 }, (_, index) => (
                  <p key={index} style={tallParagraphStyle}>
                    Tall non-scrolling line {index + 1}. Drag the resize handle
                    in the corner to change the window size.
                  </p>
                ))}
              </div>
            )}
            {activeTab === 'scrolling' && (
              <div>
                {Array.from({ length: 60 }, (_, index) => (
                  <p key={index} style={tallParagraphStyle}>
                    Scrolling line {index + 1}. This content is much longer than
                    the window, so it scrolls inside the frame.
                  </p>
                ))}
              </div>
            )}
          </TabBody>
        </TabFrame>
      </WindowContent>
    </Window>
  );
}

TabFrameStory.story = {
  name: 'in frame with fixed height'
};
