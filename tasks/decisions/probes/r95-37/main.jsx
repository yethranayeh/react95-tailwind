// R95-37 probe page: the four `scrollbars='drawn'` consumers (ScrollView, default TextInput,
// flat TextInput, bare div + Scrollbars), each with real two-axis overflow, rendered with
// the repository's own src/index and global.css. `run.mjs` drives it in Chromium in css mode
// (native styled bars) and forced-drawn mode (JS overlay).
import { useRef } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../../src/global.css';
import {
  Scrollbars,
  ScrollView,
  TextInput,
  styleReset
} from '../../../../src/index';

// The fork has no createGlobalStyle. Apply the exported reset as a document-level <style>.
const resetElement = document.createElement('style');
resetElement.textContent = styleReset;
document.head.appendChild(resetElement);

const params = new URLSearchParams(location.search);
const theme = params.get('theme') || 'original';
document.documentElement.dataset.theme = theme;

const LONG_TOKEN = 'win95scrollbar';
const WIDE = LONG_TOKEN.repeat(10);

const wideRows = count =>
  Array.from(
    { length: count },
    (_, i) => `Row ${i + 1}: wide content runs right past the box (${LONG_TOKEN.repeat(4)})`
  );

const TEXT_VALUE = Array.from(
  { length: 18 },
  (_, i) => `${String(i + 1).padStart(2, '0')}: ${WIDE} end`
).join('\n');

const headingStyle = {
  font: '600 15px/1.3 system-ui, sans-serif',
  margin: '0 0 6px'
};

const sectionStyle = { marginBottom: 18 };

function WideBlock({ rows, width }) {
  return (
    <div style={{ width }}>
      {rows.map((row, i) => (
        <div key={i} style={{ whiteSpace: 'nowrap', lineHeight: '18px' }}>
          {row}
        </div>
      ))}
    </div>
  );
}

function BareExample() {
  const targetRef = useRef(null);
  return (
    <div
      data-probe='bare-scrollbars'
      style={{ position: 'relative', width: 320, height: 180 }}
    >
      <div
        ref={targetRef}
        data-probe='bare-target'
        style={{ width: '100%', height: '100%', overflow: 'auto', padding: 8 }}
      >
        <WideBlock rows={wideRows(26)} width={420} />
      </div>
      <Scrollbars target={targetRef} />
    </div>
  );
}

function App() {
  return (
    <div
      style={{
        padding: 16,
        minHeight: '100vh',
        boxSizing: 'border-box',
        background: 'var(--t-material)',
        color: 'var(--t-material-text)',
        fontFamily: 'system-ui, sans-serif'
      }}
    >
      <h1
        data-probe='theme-label'
        style={{ font: '700 20px/1.3 system-ui, sans-serif', margin: '0 0 14px' }}
      >
        R95-37 scrollbar probe — theme: {theme}
      </h1>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>1. ScrollView scrollbars='drawn' (320×180)</h2>
        <ScrollView
          data-probe='scrollview'
          scrollbars='drawn'
          style={{ width: 320, height: 180 }}
        >
          <WideBlock rows={wideRows(26)} width={460} />
        </ScrollView>
      </section>

      <section style={sectionStyle} data-probe='textinput-default-section'>
        <h2 style={headingStyle}>
          2. TextInput multiline default variant scrollbars='drawn' (width 360)
        </h2>
        <div style={{ width: 360 }}>
          <TextInput
            multiline
            scrollbars='drawn'
            rows={6}
            wrap='off'
            defaultValue={TEXT_VALUE}
            aria-label='Default multiline input'
          />
        </div>
      </section>

      <section style={sectionStyle} data-probe='textinput-flat-section'>
        <h2 style={headingStyle}>
          3. TextInput multiline variant='flat' scrollbars='drawn' (width 360)
        </h2>
        <div
          style={{
            padding: '1rem',
            width: 360,
            boxSizing: 'content-box',
            background: 'var(--t-canvas)'
          }}
        >
          <TextInput
            multiline
            variant='flat'
            scrollbars='drawn'
            rows={6}
            wrap='off'
            defaultValue={TEXT_VALUE}
            aria-label='Flat multiline input'
          />
        </div>
      </section>

      <section style={sectionStyle}>
        <h2 style={headingStyle}>
          4. Bare div + Scrollbars (320×180, padding 8, both axes)
        </h2>
        <BareExample />
      </section>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
