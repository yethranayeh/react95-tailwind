// Flex / VisuallyHidden layout fixture: spacing token probe, Flex gap/padding,
// direction/wrap/justify/align/alignContent, grow/shrink, nested defaults, the
// polymorphic `as` prop, and VisuallyHidden in a button, a paragraph and as a
// table caption. Every case is self-contained with inline styles and testids.
import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/global.css';
import { Flex, VisuallyHidden } from '../../../src/index';

const box20 = { width: 20, height: 20, flex: 'none', background: '#888' };
const box30 = { width: 30, height: 20, flex: 'none', background: '#888' };
const block = { marginBottom: 16 };
const cell = { padding: '2px 8px', textAlign: 'left' };

const tableRows = (
  <>
    <thead>
      <tr>
        <th style={cell}>Quarter</th>
        <th style={cell}>Sales</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style={cell}>Q1</td>
        <td style={cell}>100</td>
      </tr>
      <tr>
        <td style={cell}>Q2</td>
        <td style={cell}>200</td>
      </tr>
    </tbody>
  </>
);

function App() {
  useEffect(() => {
    window.__layoutReady = true;
  }, []);

  return (
    <div style={{ padding: 16, fontFamily: 'ms_sans_serif' }}>
      {/* 1. spacing tokens */}
      <div data-testid='space-probe' style={{ padding: 'var(--space-12)', ...block }}>
        probe
      </div>

      {/* 2. Flex gap and padding */}
      <div data-testid='gap-parent' style={{ width: 300, height: 80, ...block }}>
        <Flex data-testid='gap-row' gap={8} padding={12}>
          <div data-testid='gap-c1' style={box20} />
          <div data-testid='gap-c2' style={box20} />
          <div data-testid='gap-c3' style={box20} />
        </Flex>
      </div>

      <Flex data-testid='pad-multi' padding='2px 4px 6px 8px' style={{ width: 120, ...block }}>
        <div data-testid='pad-multi-child' style={{ ...box20, width: '100%' }} />
      </Flex>

      {/* 3. direction, wrap, justify, align, alignContent */}
      <Flex data-testid='col-flex' direction='column' gap={8} style={{ width: 100, ...block }}>
        <div data-testid='col-c1' style={box20} />
        <div data-testid='col-c2' style={box20} />
      </Flex>

      <div style={{ width: 70, ...block }}>
        <Flex data-testid='wrap-flex' wrap='wrap' gap={8}>
          <div data-testid='wrap-c1' style={box30} />
          <div data-testid='wrap-c2' style={box30} />
          <div data-testid='wrap-c3' style={box30} />
        </Flex>
      </div>

      <Flex
        data-testid='between-flex'
        justify='space-between'
        padding='0 4px'
        style={{ width: 300, ...block }}
      >
        <div data-testid='between-c1' style={box20} />
        <div data-testid='between-c2' style={box20} />
      </Flex>

      <Flex data-testid='center-flex' align='center' style={{ width: 200, height: 100, ...block }}>
        <div data-testid='center-child' style={box20} />
      </Flex>

      <Flex
        data-testid='stretch-flex'
        align='stretch'
        style={{ width: 200, height: 100, ...block }}
      >
        <div data-testid='stretch-child' style={{ width: 20, background: '#888' }} />
      </Flex>

      <Flex
        data-testid='content-between-flex'
        wrap='wrap'
        alignContent='space-between'
        style={{ width: 70, height: 100, ...block }}
      >
        <div data-testid='cb-c1' style={box30} />
        <div data-testid='cb-c2' style={box30} />
        <div data-testid='cb-c3' style={box30} />
      </Flex>

      {/* 4. grow: a fixed sibling plus a grow item whose nowrap content is wider
          (or taller) than the space it receives; overflow:hidden keeps the
          clipped content from leaking into the container's scroll overflow. */}
      <Flex data-testid='grow-row' style={{ width: 300, height: 40, ...block }}>
        <div
          data-testid='grow-sibling'
          style={{ width: 100, height: 20, flex: 'none', background: '#888' }}
        />
        <Flex data-testid='grow-item' grow style={{ overflow: 'hidden' }}>
          <span style={{ whiteSpace: 'nowrap' }}>
            This sentence is deliberately much wider than the 200px left over beside its sibling.
          </span>
        </Flex>
      </Flex>

      <Flex
        data-testid='grow-col'
        direction='column'
        style={{ width: 100, height: 100, ...block }}
      >
        <div
          data-testid='grow-col-sibling'
          style={{ width: 30, height: 30, flex: 'none', background: '#888' }}
        />
        <Flex data-testid='grow-col-item' grow style={{ overflow: 'hidden' }}>
          <div style={{ height: 300, width: 30 }}>tall content</div>
        </Flex>
      </Flex>

      {/* 5. nested defaults */}
      <Flex
        data-testid='outer-flex'
        align='center'
        justify='space-between'
        gap={20}
        wrap='wrap'
        style={{ width: 300, ...block }}
      >
        <div style={box20} />
        <Flex data-testid='nested'>
          <div data-testid='nested-c1' style={box20} />
          <div data-testid='nested-c2' style={box20} />
        </Flex>
      </Flex>

      {/* 6. polymorphic as */}
      <Flex as='section' data-testid='as-section' style={block}>
        <span>section content</span>
      </Flex>

      {/* 7. VisuallyHidden */}
      <button data-testid='vh-button' type='button' style={{ ...block }}>
        <VisuallyHidden>Delete file</VisuallyHidden>
      </button>

      <div style={{ ...block }}>
        <p data-testid='vh-p-hidden' style={{ margin: 0 }}>
          <VisuallyHidden data-testid='vh-inline'>Hidden note</VisuallyHidden>Visible
        </p>
        <p data-testid='vh-p-plain' style={{ margin: 0 }}>
          Visible
        </p>
      </div>

      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        <table data-testid='vh-table-with-caption'>
          <VisuallyHidden as='caption' data-testid='vh-caption'>
            Quarterly sales
          </VisuallyHidden>
          {tableRows}
        </table>
        <table data-testid='vh-table-plain'>{tableRows}</table>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
