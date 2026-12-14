// R95-22 probe page: the fork's own `Tooltip`, in scenarios laid out so they do not overlap
// in the 800x600 viewport. `run.mjs` drives it in Chromium; nothing here is imported by the
// library.
//
// The page is built with the repository root as the Vite root (see `vite.config.mjs`) so
// @tailwindcss/vite scans `src/`: the component's classes only paint -- and the tooltip
// only has a real size to place -- when the utilities exist.
import { createRoot } from 'react-dom/client';
import { Tooltip, styleReset } from '../../../../src/index';

// The fork has no global-style helper. Applying the exported reset as a document-level
// <style> is the consumer contract (same as R95-17 and test/visual/fork/main.jsx); its rules
// are layered into `base`, so appending it after the built stylesheet still loses to
// utilities.
const resetElement = document.createElement('style');
resetElement.textContent = styleReset;
document.head.appendChild(resetElement);

const at = (top, left, extra = {}) => ({
  position: 'absolute',
  top,
  left,
  ...extra
});

function App() {
  return (
    <>
      {/* 1. Plain content: no focusable child, so the wrapper is the trigger. */}
      <div data-probe='plain' style={at(90, 20)}>
        <Tooltip text='Plain tip' enterDelay={0}>
          <span>Plain content</span>
        </Tooltip>
      </div>

      {/* The same kind of content but with tabindex="0" on the child: the child is the
          focusable one, so the trigger rules pick the child, not the wrapper. */}
      <div data-probe='plain-focusable' style={at(90, 220)}>
        <Tooltip text='Focusable child tip' enterDelay={0}>
          <span tabIndex={0}>Focusable span</span>
        </Tooltip>
      </div>

      {/* 2. Button child: the button is the trigger; a second button follows it. */}
      <div data-probe='button' style={at(90, 430)}>
        <Tooltip text='Button tip' enterDelay={0}>
          <button id='tooltip-button' type='button'>
            Hover me
          </button>
        </Tooltip>
        <button id='after-button' type='button'>
          After
        </button>
      </div>

      {/* 6. Real enterDelay / leaveDelay values: 250ms / 200ms. */}
      <div data-probe='timing' style={at(90, 640)}>
        <Tooltip text='Timing tip' enterDelay={250} leaveDelay={200}>
          <button id='timing-button' type='button'>
            Timing
          </button>
        </Tooltip>
      </div>

      {/* 3. One trigger per placement, with room on every side. */}
      <div data-probe='place-top' style={at(260, 120)}>
        <Tooltip position='top' text='Top tip' enterDelay={0}>
          <span>top</span>
        </Tooltip>
      </div>
      <div data-probe='place-bottom' style={at(260, 300)}>
        <Tooltip position='bottom' text='Bottom tip' enterDelay={0}>
          <span>bottom</span>
        </Tooltip>
      </div>
      <div data-probe='place-left' style={at(300, 480)}>
        <Tooltip position='left' text='Left tip' enterDelay={0}>
          <span>left</span>
        </Tooltip>
      </div>
      <div data-probe='place-right' style={at(300, 650)}>
        <Tooltip position='right' text='Right tip' enterDelay={0}>
          <span>right</span>
        </Tooltip>
      </div>

      {/* 4. Flips at the viewport edges. */}
      <div data-probe='flip-top' style={at(4, 300)}>
        <Tooltip position='top' text='Flip top tip' enterDelay={0}>
          <span>flip top</span>
        </Tooltip>
      </div>
      <div data-probe='flip-left' style={at(430, 4)}>
        <Tooltip position='left' text='Flip left tip' enterDelay={0}>
          <span>flip left</span>
        </Tooltip>
      </div>

      {/* 5. A trigger inside a scrollable container. */}
      <div
        data-testid='scroll-box'
        style={at(350, 600, {
          width: 160,
          height: 110,
          overflow: 'auto'
        })}
      >
        <div style={{ height: 320 }}>
          <div data-probe='scroll-container' style={{ marginTop: 70, marginLeft: 10 }}>
            <Tooltip position='top' text='Container tip' enterDelay={0}>
              <span>in box</span>
            </Tooltip>
          </div>
        </div>
      </div>

      {/* 5b. A trigger that scrolls with the window. */}
      <div data-probe='scroll-window' style={at(500, 300)}>
        <Tooltip position='top' text='Window tip' enterDelay={0}>
          <span>scroll me</span>
        </Tooltip>
      </div>

      {/* Gives the document enough height for window scrolling. */}
      <div id='page-spacer' style={{ height: 1400 }} />
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
