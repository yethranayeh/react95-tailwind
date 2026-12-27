import React, { useMemo, useState } from 'react';
import { VisuallyHidden } from '../VisuallyHidden';
import { Window, WindowContent, WindowHeader } from '../Window';
import {
  Table,
  TableBody,
  TableDataCell,
  TableHead,
  TableHeadCell,
  TableRow,
  TABLE_DENSE_ROW_HEIGHT
} from './Table';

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
  title: 'Controls/Table',
  component: Table,
  subcomponents: {
    Table,
    TableBody,
    TableHead,
    TableRow,
    TableHeadCell,
    TableDataCell
  },
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <Window style={{ width: 320 }}>
      <WindowHeader>Pokedex.exe</WindowHeader>
      <WindowContent>
        <Table>
          <TableHead>
            <TableRow>
              <TableHeadCell>Type</TableHeadCell>
              <TableHeadCell>Name</TableHeadCell>
              <TableHeadCell disabled>Level</TableHeadCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableDataCell style={{ textAlign: 'center' }}>
                <span role='img' aria-label='LEAF'>
                  🌿
                </span>
              </TableDataCell>
              <TableDataCell>Bulbasaur</TableDataCell>
              <TableDataCell>64</TableDataCell>
            </TableRow>
            <TableRow>
              <TableDataCell style={{ textAlign: 'center' }}>
                <span role='img' aria-label='fire'>
                  🔥
                </span>
              </TableDataCell>
              <TableDataCell>Charizard</TableDataCell>
              <TableDataCell>209</TableDataCell>
            </TableRow>
            <TableRow>
              <TableDataCell style={{ textAlign: 'center' }}>
                <span role='img' aria-label='lightning'>
                  ⚡
                </span>
              </TableDataCell>
              <TableDataCell>Pikachu</TableDataCell>
              <TableDataCell>82</TableDataCell>
            </TableRow>
          </TableBody>
        </Table>
      </WindowContent>
    </Window>
  );
}

Default.story = {
  name: 'default'
};

type SortKey = 'name' | 'size' | 'type';
type SortState = { key: SortKey; direction: 'asc' | 'desc' };
type FileEntry = { name: string; size: number; type: string };

const FILES: FileEntry[] = [
  { name: 'Readme.txt', size: 4, type: 'Text Document' },
  { name: 'Budget.xls', size: 128, type: 'Spreadsheet' },
  { name: 'Holiday.png', size: 2048, type: 'Image' },
  { name: 'Setup.exe', size: 1536, type: 'Application' },
  { name: 'Notes.txt', size: 12, type: 'Text Document' },
  { name: 'Archive.zip', size: 4096, type: 'Compressed Folder' },
  { name: 'Logo.bmp', size: 512, type: 'Image' },
  { name: 'Report.doc', size: 96, type: 'Document' },
  { name: 'Music.wav', size: 8192, type: 'Sound' },
  { name: 'Config.ini', size: 2, type: 'Configuration' }
];

export function Dense() {
  const [sort, setSort] = useState<SortState>({ key: 'name', direction: 'asc' });
  const [selected, setSelected] = useState<string | null>(null);

  const toggleSort = (key: SortKey) => {
    setSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    );
  };

  const sortProp = (key: SortKey) => (sort.key === key ? sort.direction : null);

  const rows = [...FILES].sort((a, b) => {
    const left = a[sort.key];
    const right = b[sort.key];
    const result =
      typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right));
    return sort.direction === 'asc' ? result : -result;
  });

  return (
    <Window style={{ width: 440 }}>
      <WindowHeader>Explorer.exe</WindowHeader>
      <WindowContent>
        <div style={{ height: 168 }}>
          <Table dense stickyHeader scrollbars='drawn'>
            <VisuallyHidden as='caption'>Files</VisuallyHidden>
            <TableHead>
              <TableRow>
                <TableHeadCell
                  sort={sortProp('name')}
                  onClick={() => toggleSort('name')}
                >
                  Name
                </TableHeadCell>
                <TableHeadCell
                  numeric
                  sort={sortProp('size')}
                  onClick={() => toggleSort('size')}
                >
                  Size
                </TableHeadCell>
                <TableHeadCell
                  sort={sortProp('type')}
                  onClick={() => toggleSort('type')}
                >
                  Type
                </TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow
                  key={row.name}
                  selectable
                  selected={selected === row.name}
                  onClick={() =>
                    setSelected((prev) => (prev === row.name ? null : row.name))
                  }
                >
                  <TableDataCell>{row.name}</TableDataCell>
                  <TableDataCell numeric>{row.size} KB</TableDataCell>
                  <TableDataCell>{row.type}</TableDataCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </WindowContent>
    </Window>
  );
}

Dense.story = {
  name: 'dense'
};

const VIRTUAL_ROW_COUNT = 5000;
const VIRTUAL_HEIGHT = 168;
const VIRTUAL_OVERSCAN = 3;

export function Virtualized() {
  const rows = useMemo(
    () =>
      Array.from({ length: VIRTUAL_ROW_COUNT }, (_, index) => ({
        id: index,
        name: `File ${index + 1}.txt`,
        size: ((index * 37) % 4096) + 1,
        type: 'Text Document'
      })),
    []
  );
  const [scrollTop, setScrollTop] = useState(0);

  const start = Math.max(
    0,
    Math.floor(scrollTop / TABLE_DENSE_ROW_HEIGHT) - VIRTUAL_OVERSCAN
  );
  const end = Math.min(
    rows.length,
    Math.ceil((scrollTop + VIRTUAL_HEIGHT) / TABLE_DENSE_ROW_HEIGHT) +
      VIRTUAL_OVERSCAN
  );
  const visibleRows = rows.slice(start, end);

  const handleScroll = (event: React.UIEvent<HTMLTableElement>) => {
    setScrollTop(event.currentTarget.scrollTop);
  };

  return (
    <Window style={{ width: 440 }}>
      <WindowHeader>Virtual.exe</WindowHeader>
      <WindowContent>
        <div style={{ height: VIRTUAL_HEIGHT }}>
          <Table
            dense
            stickyHeader
            scrollbars='drawn'
            onScroll={handleScroll}
          >
            <TableHead>
              <TableRow>
                <TableHeadCell>Name</TableHeadCell>
                <TableHeadCell numeric>Size</TableHeadCell>
                <TableHeadCell>Type</TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {start > 0 && (
                <tr aria-hidden='true'>
                  <td
                    colSpan={3}
                    style={{
                      height: start * TABLE_DENSE_ROW_HEIGHT,
                      padding: 0,
                      border: 0
                    }}
                  />
                </tr>
              )}
              {visibleRows.map((row) => (
                <TableRow key={row.id}>
                  <TableDataCell>{row.name}</TableDataCell>
                  <TableDataCell numeric>{row.size} KB</TableDataCell>
                  <TableDataCell>{row.type}</TableDataCell>
                </TableRow>
              ))}
              {end < rows.length && (
                <tr aria-hidden='true'>
                  <td
                    colSpan={3}
                    style={{
                      height: (rows.length - end) * TABLE_DENSE_ROW_HEIGHT,
                      padding: 0,
                      border: 0
                    }}
                  />
                </tr>
              )}
            </TableBody>
          </Table>
        </div>
      </WindowContent>
    </Window>
  );
}

Virtualized.story = {
  name: 'dense virtualized'
};

export function NoRows() {
  return (
    <Window style={{ width: 360 }}>
      <WindowHeader>Empty.exe</WindowHeader>
      <WindowContent>
        <div style={{ height: 120 }}>
          <Table dense stickyHeader scrollbars='drawn'>
            <TableHead>
              <TableRow>
                <TableHeadCell>Name</TableHeadCell>
                <TableHeadCell numeric>Size</TableHeadCell>
                <TableHeadCell>Type</TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody />
          </Table>
        </div>
      </WindowContent>
    </Window>
  );
}

NoRows.story = {
  name: 'dense no rows'
};

export function VeryLongTexts() {
  return (
    <Window style={{ width: 360 }}>
      <WindowHeader>Long.exe</WindowHeader>
      <WindowContent>
        <Table dense>
          <colgroup>
            <col style={{ width: '45%' }} />
            <col style={{ width: '20%' }} />
            <col style={{ width: '35%' }} />
          </colgroup>
          <TableHead>
            <TableRow>
              <TableHeadCell>
                A very long file name column header that should be truncated
              </TableHeadCell>
              <TableHeadCell numeric>Size in bytes</TableHeadCell>
              <TableHeadCell>
                Type of the file and its very long description
              </TableHeadCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableDataCell>
                this_is_an_extremely_long_unbreakable_filename_without_any_spaces_0123456789_abcdefghijklmnopqrstuvwxyz.txt
              </TableDataCell>
              <TableDataCell numeric>1234567890</TableDataCell>
              <TableDataCell>
                A long type description that keeps going and going without end
              </TableDataCell>
            </TableRow>
            <TableRow>
              <TableDataCell>
                Another very long file name that should be truncated with an
                ellipsis in the dense table
              </TableDataCell>
              <TableDataCell numeric>987654321</TableDataCell>
              <TableDataCell>
                Supercalifragilisticexpialidocious_unbreakable_type_token
              </TableDataCell>
            </TableRow>
            <TableRow>
              <TableDataCell>Short.txt</TableDataCell>
              <TableDataCell numeric>7</TableDataCell>
              <TableDataCell>Text Document</TableDataCell>
            </TableRow>
          </TableBody>
        </Table>
      </WindowContent>
    </Window>
  );
}

VeryLongTexts.story = {
  name: 'dense very long texts'
};
