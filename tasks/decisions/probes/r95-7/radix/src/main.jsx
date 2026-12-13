import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import * as Popover from '@radix-ui/react-popover';
import * as Select from '@radix-ui/react-select';

const params = new URLSearchParams(location.search);
const mode = params.get('mode') ?? 'popover';
const modal = params.get('modal') === '1';

const ITEMS = [
  ['apple', 'Apple'],
  ['banana', 'Banana'],
  ['cherry', 'Cherry'],
  ['redwood', 'Redwood'],
  ['blueberry', 'Blueberry'],
  ['raspberry', 'Raspberry'],
];

const btn = { font: '13px/1.2 sans-serif', padding: '6px 10px' };

function PopoverFixture({ layout, modal }) {
  const edge = layout === 'edge';
  const plain = layout === 'plain';
  return (
    <>
      <button id="before" style={btn}>before</button>
      <input id="before-input" aria-label="before input" />
      <a id="link" href="#somewhere">link</a>
      <Popover.Root modal={modal}>
        <Popover.Trigger
          id="trigger"
          style={
            edge
              ? { ...btn, position: 'fixed', right: 8, bottom: 8, width: 100, height: 32, boxSizing: 'border-box' }
              : { ...btn, margin: '40px' }
          }
        >
          open
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            id="content"
            side="bottom"
            align="start"
            style={
              edge
                ? { width: 240, height: 180, boxSizing: 'border-box', background: '#ffffcc', border: '1px solid #000' }
                : { width: 240, height: 120, boxSizing: 'border-box', background: '#ffffcc', border: '1px solid #000' }
            }
          >
            {plain ? (
              <div id="plain-text">plain content</div>
            ) : (
              <>
                <input id="inside-input" aria-label="inside input" />
                <button id="inside" style={btn}>inside</button>
              </>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <button id="outside" style={{ ...btn, position: 'fixed', left: 8, top: edge ? 8 : 220 }}>outside</button>
    </>
  );
}

function SelectFixture({ insideForm, usePortal }) {
  const [value, setValue] = React.useState('');
  const content = (
    <Select.Content id="content" style={{ background: '#ffffcc', border: '1px solid #000' }}>
      <Select.Viewport id="viewport">
        {ITEMS.map(([v, l]) => (
          <Select.Item key={v} value={v} id={`item-${v}`} style={{ padding: '4px 8px' }}>
            <Select.ItemText>{l}</Select.ItemText>
            <Select.ItemIndicator>*</Select.ItemIndicator>
          </Select.Item>
        ))}
      </Select.Viewport>
    </Select.Content>
  );
  const root = (
    <Select.Root value={value} onValueChange={setValue} name="fruit">
      <Select.Trigger id="trigger" aria-label="fruit" style={{ ...btn, width: 200 }}>
        <Select.Value placeholder="pick a fruit" />
      </Select.Trigger>
      {usePortal ? <Select.Portal>{content}</Select.Portal> : content}
    </Select.Root>
  );
  const body = (
    <>
      {root}
      <input id="after" aria-label="after" />
    </>
  );
  return (
    <>
      {insideForm ? <form id="form">{body}</form> : <div id="formwrap">{body}</div>}
      <div id="val">{value}</div>
    </>
  );
}

function App() {
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.documentElement.dataset.ready = '1';
    }));
  }, []);

  if (mode.startsWith('select')) {
    return <SelectFixture insideForm={mode === 'select'} usePortal={mode !== 'select-noportal'} />;
  }
  return <PopoverFixture layout={mode === 'focus' ? 'focus' : mode === 'plain' ? 'plain' : 'edge'} modal={modal} />;
}

createRoot(document.getElementById('root')).render(<App />);
