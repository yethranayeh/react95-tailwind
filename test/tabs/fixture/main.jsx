// TabFrame layout fixture: fixed-height parents (short, tall native, tall drawn),
// auto-height parents next to a standalone TabBody, and the selected tab's overlap
// with the frame for the pixel check.
import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/global.css';
import { Tab, TabBody, TabFrame, Tabs } from '../../../src/index';

const tabs = (id, testId) => (
  <Tabs data-testid={testId} id={id} value='one' onChange={() => {}}>
    <Tab value='one'>One</Tab>
    <Tab value='two'>Two</Tab>
  </Tabs>
);

const shortContent = <p style={{ margin: 0 }}>Short content.</p>;

const tallContent = (
  <div>
    {Array.from({ length: 40 }, (_, index) => (
      <p key={index} style={{ margin: '0 0 16px 0' }}>
        Line {index + 1}. This paragraph makes the content taller than the
        fixed-height parent and wider than one line.
      </p>
    ))}
  </div>
);

const fixedParent = { width: 420, height: 300, marginBottom: 16 };
const autoWrap = { width: 320 };

function App() {
  useEffect(() => {
    window.__tabsReady = true;
  }, []);

  return (
    <div style={{ padding: 8, fontFamily: 'ms_sans_serif' }}>
      <div data-testid='a-parent' style={fixedParent}>
        <TabFrame data-testid='a-frame'>
          {tabs('a', 'a-tabs')}
          <TabBody data-testid='a-body' id='a-panel-0' aria-labelledby='a-tab-0'>
            {shortContent}
          </TabBody>
        </TabFrame>
      </div>

      <div data-testid='b-native-parent' style={fixedParent}>
        <TabFrame data-testid='b-native-frame'>
          {tabs('bn', 'b-native-tabs')}
          <TabBody data-testid='b-native-body'>{tallContent}</TabBody>
        </TabFrame>
      </div>

      <div data-testid='b-drawn-parent' style={fixedParent}>
        <TabFrame data-testid='b-drawn-frame' scrollbars='drawn'>
          {tabs('bd', 'b-drawn-tabs')}
          <TabBody data-testid='b-drawn-body'>{tallContent}</TabBody>
        </TabFrame>
      </div>

      <div data-testid='d-parent' style={{ width: 420, height: 200, marginBottom: 16 }}>
        <TabFrame data-testid='d-frame'>
          {tabs('d', 'd-tabs')}
          <TabBody data-testid='d-body'>{shortContent}</TabBody>
        </TabFrame>
      </div>

      <section
        style={{
          display: 'flex',
          gap: 24,
          alignItems: 'flex-start',
          marginBottom: 16
        }}
      >
        <div data-testid='c-short-wrap' style={autoWrap}>
          <TabFrame data-testid='c-short-frame'>
            {tabs('cs', 'c-short-tabs')}
            <TabBody data-testid='c-short-body'>{shortContent}</TabBody>
          </TabFrame>
        </div>
        <div style={autoWrap}>
          <TabBody data-testid='c-short-standalone' style={{ width: 320 }}>
            {shortContent}
          </TabBody>
        </div>
      </section>

      <section style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        <div data-testid='c-tall-wrap' style={autoWrap}>
          <TabFrame data-testid='c-tall-frame'>
            {tabs('ct', 'c-tall-tabs')}
            <TabBody data-testid='c-tall-body'>{tallContent}</TabBody>
          </TabFrame>
        </div>
        <div style={autoWrap}>
          <TabBody data-testid='c-tall-standalone' style={{ width: 320 }}>
            {tallContent}
          </TabBody>
        </div>
      </section>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
