// Table layout fixture: dense tables with native/drawn/no scrollbars, sticky
// headers, numeric columns, a sortable header, long truncated text, an empty
// body, and a flex-filled table.
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/global.css';
import {
  TABLE_DENSE_ROW_HEIGHT,
  Table,
  TableBody,
  TableDataCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from '../../../src/index';

const rows = (count, prefix) =>
  Array.from({ length: count }, (_, index) => (
    <TableRow key={index}>
      <TableDataCell>
        {prefix} {index + 1}
      </TableDataCell>
      <TableDataCell numeric>{index + 1}</TableDataCell>
    </TableRow>
  ));

const header = (
  <TableHead>
    <TableRow>
      <TableHeadCell>Name</TableHeadCell>
      <TableHeadCell numeric>Qty</TableHeadCell>
    </TableRow>
  </TableHead>
);

function SortableTable() {
  const [sort, setSort] = useState('asc');
  const toggle = () => setSort(current => (current === 'asc' ? 'desc' : 'asc'));
  return (
    <div data-testid='e-parent' style={{ width: 420, marginBottom: 16 }}>
      <Table data-testid='e-table' dense>
        <TableHead>
          <TableRow>
            <TableHeadCell
              data-testid='e-sort-header'
              numeric
              sort={sort}
              onClick={toggle}
            >
              Size
            </TableHeadCell>
            <TableHeadCell>Label</TableHeadCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableDataCell numeric>1</TableDataCell>
            <TableDataCell>Small</TableDataCell>
          </TableRow>
          <TableRow>
            <TableDataCell numeric>2</TableDataCell>
            <TableDataCell>Large</TableDataCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}

function App() {
  useEffect(() => {
    window.__denseRowHeight = TABLE_DENSE_ROW_HEIGHT;
    window.__tableReady = true;
  }, []);

  return (
    <div style={{ padding: 8, fontFamily: 'ms_sans_serif' }}>
      <div
        data-testid='a-parent'
        style={{ width: 420, height: 140, marginBottom: 16 }}
      >
        <Table
          data-testid='a-table'
          dense
          stickyHeader
          scrollbars='native'
        >
          {header}
          <TableBody>{rows(10, 'Item')}</TableBody>
        </Table>
      </div>

      <div
        data-testid='b-parent'
        style={{ width: 420, height: 200, marginBottom: 16 }}
      >
        <Table
          data-testid='b-table'
          dense
          stickyHeader
          scrollbars='native'
        >
          {header}
          <TableBody>{rows(2, 'Short')}</TableBody>
        </Table>
      </div>

      <div
        data-testid='c-parent'
        style={{ width: 420, height: 140, marginBottom: 16 }}
      >
        <Table data-testid='c-table' dense stickyHeader scrollbars='drawn'>
          {header}
          <TableBody>{rows(10, 'Drawn')}</TableBody>
        </Table>
      </div>

      <SortableTable />

      <div data-testid='f-parent' style={{ width: 320, marginBottom: 16 }}>
        <Table data-testid='f-table' dense>
          <colgroup>
            <col style={{ width: '40%' }} />
            <col style={{ width: '60%' }} />
          </colgroup>
          <TableHead>
            <TableRow>
              <TableHeadCell>
                Extremely long header label that must not wrap
              </TableHeadCell>
              <TableHeadCell>
                Another very long header label to clip
              </TableHeadCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableDataCell>
                Supercalifragilisticexpialidocious-unbroken-long-cell-value
              </TableDataCell>
              <TableDataCell>
                AnotherUnreasonablyLongCellValueWithoutAnySpacesAtAll
              </TableDataCell>
            </TableRow>
            <TableRow>
              <TableDataCell>short</TableDataCell>
              <TableDataCell>
                Second very long text value that overflows its column width
              </TableDataCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <div data-testid='g-parent' style={{ width: 420, marginBottom: 16 }}>
        <Table data-testid='g-table' dense>
          {header}
          <TableBody data-testid='g-body' />
        </Table>
      </div>

      <div
        data-testid='h-parent'
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: 420,
          height: 160,
          marginBottom: 16,
        }}
      >
        <Table
          data-testid='h-table'
          dense
          stickyHeader
          scrollbars='native'
        >
          {header}
          <TableBody>{rows(12, 'Flex')}</TableBody>
        </Table>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
