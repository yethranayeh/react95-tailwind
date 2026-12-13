// R95-17 probe page: the fork's own `Select`, twice, at opposite viewport corners, inside
// a real <form>. `run.mjs` drives it in Chromium; nothing here is imported by the library.
//
// The page is built with the repository root as the Vite root (see `vite.config.mjs`) so
// @tailwindcss/vite scans `src/`: the component's classes only paint -- and the dropdown
// only has a real height to overflow -- when the utilities exist.
import { createRoot } from 'react-dom/client';
import { Select, styleReset } from '../../../../src/index';

// The fork has no createGlobalStyle. Applying the exported reset as a document-level
// <style> is the consumer contract (same as test/visual/fork/main.jsx); its rules are
// layered into `base`, so appending it after the built stylesheet still loses to utilities.
const resetElement = document.createElement('style');
resetElement.textContent = styleReset;
document.head.appendChild(resetElement);

// Fourteen options at the component's 32px row height: 452px of menu, which cannot fit in
// the 600px viewport below a trigger anchored 16px from the bottom, and easily fits above
// a trigger anchored 16px from the top.
const EDITIONS = [
  { label: 'Windows 1.0', value: 'win10' },
  { label: 'Windows 2.0', value: 'win20' },
  { label: 'Windows 3.0', value: 'win30' },
  { label: 'Windows 3.1', value: 'win31' },
  { label: 'Windows 95', value: 'win95' },
  { label: 'Windows 98', value: 'win98' },
  { label: 'Windows Me', value: 'winme' },
  { label: 'Windows 2000', value: 'win2000' },
  { label: 'Windows XP', value: 'winxp' },
  { label: 'Windows Vista', value: 'winvista' },
  { label: 'Windows 7', value: 'win7' },
  { label: 'Windows 8', value: 'win8' },
  { label: 'Windows 8.1', value: 'win81' },
  { label: 'Windows 10', value: 'win10final' }
];

const cornerStyle = corner => ({
  position: 'absolute',
  width: 240,
  ...corner
});

function App() {
  return (
    <form id='probe-form'>
      <div data-probe='top-left' style={cornerStyle({ top: 16, left: 16 })}>
        <Select
          aria-label='Top left'
          defaultValue='win95'
          name='edition'
          options={EDITIONS}
          width='240px'
        />
      </div>
      <div data-probe='bottom-right' style={cornerStyle({ right: 16, bottom: 16 })}>
        <Select
          aria-label='Bottom right'
          defaultValue='win95'
          options={EDITIONS}
          width='240px'
        />
      </div>
    </form>
  );
}

createRoot(document.getElementById('root')).render(<App />);
