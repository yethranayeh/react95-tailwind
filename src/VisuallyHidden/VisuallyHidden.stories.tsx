import React from 'react';
import { Button } from '../Button';
import {
  Table,
  TableBody,
  TableDataCell,
  TableHead,
  TableHeadCell,
  TableRow
} from '../Table';
import { VisuallyHidden } from './VisuallyHidden';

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
  title: 'Other/VisuallyHidden',
  component: VisuallyHidden,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        gap: 12,
        padding: 12,
        background: 'var(--t-material)'
      }}
    >
      <Button>
        <VisuallyHidden>Close window</VisuallyHidden>×
      </Button>
      <span style={{ color: 'var(--t-material-text)' }}>
        The button above shows only an icon (×); its accessible name comes
        from the visually hidden text.
      </span>
    </div>
  );
}

Default.story = {
  name: 'default'
};

export function Caption() {
  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        gap: 8,
        padding: 12,
        background: 'var(--t-material)',
        color: 'var(--t-material-text)'
      }}
    >
      <Table>
        <VisuallyHidden as='caption'>Quarterly sales</VisuallyHidden>
        <TableHead>
          <TableRow>
            <TableHeadCell>Item</TableHeadCell>
            <TableHeadCell>Sold</TableHeadCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableDataCell>Shoes</TableDataCell>
            <TableDataCell>12</TableDataCell>
          </TableRow>
          <TableRow>
            <TableDataCell>Hats</TableDataCell>
            <TableDataCell>7</TableDataCell>
          </TableRow>
        </TableBody>
      </Table>
      <span>
        The table has a visually hidden caption; it adds no visible height.
      </span>
    </div>
  );
}

Caption.story = {
  name: 'caption'
};
