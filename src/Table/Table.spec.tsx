import { fireEvent, waitFor } from '@testing-library/react';
import React, { createRef } from 'react';

import { renderWithTheme } from '../../test/utils';

import { TABLE_DENSE_ROW_HEIGHT } from './index';
import { Table } from './Table';
import { TableDataCell } from './TableDataCell';
import { TableHeadCell } from './TableHeadCell';
import { TableRow } from './TableRow';

describe('<Table />', () => {
  it('renders Table', () => {
    const { container } = renderWithTheme(<Table />);
    const table = container.firstElementChild;

    expect(table).toBeInTheDocument();
  });
  it('renders table element', () => {
    const { getByRole } = renderWithTheme(<Table />);

    expect(getByRole('table')).toBeInTheDocument();
  });
  it('renders children', () => {
    const { getByTestId } = renderWithTheme(
      <Table>
        <tbody data-testid='children' />
      </Table>
    );
    expect(getByTestId('children')).toBeInTheDocument();
  });

  it('renders a wrapper div with the inset surface but no shadow', () => {
    const { getByRole } = renderWithTheme(<Table />);
    const wrapper = getByRole('table').parentElement;

    expect(wrapper?.tagName).toBe('DIV');
    expect(wrapper).toHaveClass('inset-surface');
    expect(wrapper).not.toHaveClass('inset-surface-shadow');
  });

  it('forwards its ref to the table element', () => {
    const ref = createRef<HTMLTableElement>();
    const { getByRole, unmount } = renderWithTheme(<Table ref={ref} />);

    expect(ref.current).toBe(getByRole('table'));
    expect(ref.current?.tagName).toBe('TABLE');

    unmount();

    expect(ref.current).toBeNull();
  });

  it('keeps a custom className on the table element', () => {
    const { getByRole } = renderWithTheme(<Table className='my-table' />);

    expect(getByRole('table')).toHaveClass('my-table');
    expect(getByRole('table')).toHaveClass('table');
  });

  describe('default output', () => {
    it('renders the table directly in the wrapper with the existing classes', () => {
      const { container, getByRole } = renderWithTheme(
        <Table>
          <tbody>
            <TableRow>
              <TableDataCell>cell</TableDataCell>
            </TableRow>
          </tbody>
        </Table>
      );
      const table = getByRole('table');
      const wrapper = container.querySelector('.inset-surface') as HTMLElement;
      const row = container.querySelector('tr') as HTMLElement;

      expect(wrapper.children).toHaveLength(1);
      expect(wrapper.firstElementChild).toBe(table);
      expect(container.querySelector('.custom-scrollbar')).toBeNull();
      expect(container.querySelector('.overflow-auto')).toBeNull();
      expect(table).toHaveClass('text-[1rem]');
      expect(table).not.toHaveClass('table-fixed');
      expect(table).not.toHaveClass('text-[12px]');
      expect(row).toHaveClass('h-[34px]', 'leading-[34px]');
      expect(row.style.height).toBe('');
      expect(row.style.lineHeight).toBe('');
    });
  });

  describe('prop: dense', () => {
    it('exports TABLE_DENSE_ROW_HEIGHT as 24', () => {
      expect(TABLE_DENSE_ROW_HEIGHT).toBe(24);
    });

    it('adds table-fixed and text-[12px] to the table', () => {
      const { getByRole } = renderWithTheme(<Table dense />);
      const table = getByRole('table');

      expect(table).toHaveClass('table-fixed');
      expect(table).toHaveClass('text-[12px]');
    });

    it('gives dense rows inline height and line-height from TABLE_DENSE_ROW_HEIGHT', () => {
      const { container } = renderWithTheme(
        <Table dense>
          <tbody>
            <TableRow>
              <TableDataCell>cell</TableDataCell>
            </TableRow>
          </tbody>
        </Table>
      );
      const row = container.querySelector('tr') as HTMLElement;

      expect(row.style.height).toBe(`${TABLE_DENSE_ROW_HEIGHT}px`);
      expect(row.style.lineHeight).toBe(`${TABLE_DENSE_ROW_HEIGHT}px`);
    });
  });

  describe('prop: scrollbars', () => {
    it('renders an inner scroll div for native scrollbars', () => {
      const scrollRef = createRef<HTMLDivElement>();
      const { container, getByRole } = renderWithTheme(
        <Table scrollbars='native' scrollRef={scrollRef}>
          <tbody />
        </Table>
      );
      const wrapper = container.querySelector('.inset-surface') as HTMLElement;
      const scroll = wrapper.firstElementChild as HTMLElement;
      const table = getByRole('table');

      expect(wrapper).toHaveClass('inset-surface');
      expect(wrapper).toHaveClass(
        'flex',
        'h-full',
        'min-h-0',
        'min-w-0',
        'flex-auto',
        'flex-col'
      );
      expect(scroll).not.toBe(table);
      expect(scroll).toHaveClass(
        'overflow-auto',
        'custom-scrollbar',
        'box-border',
        'h-full',
        'w-full'
      );
      expect(scroll.firstElementChild).toBe(table);
      expect(scrollRef.current).toBe(scroll);
    });

    it('does not attach scrollRef without a scroll region', () => {
      const scrollRef = createRef<HTMLDivElement>();
      renderWithTheme(<Table scrollRef={scrollRef} />);

      expect(scrollRef.current).toBeNull();
    });

    it('fires onScroll from the scroll div in scroll mode and not from the table', () => {
      const handleScroll = vi.fn();
      const { getByRole } = renderWithTheme(
        <Table scrollbars='native' onScroll={handleScroll}>
          <tbody />
        </Table>
      );
      const table = getByRole('table');
      const scroll = table.parentElement as HTMLElement;

      fireEvent.scroll(scroll);
      expect(handleScroll).toHaveBeenCalledTimes(1);

      fireEvent.scroll(table);
      expect(handleScroll).toHaveBeenCalledTimes(1);
    });

    it('keeps onScroll on the table in default mode', () => {
      const handleScroll = vi.fn();
      const { getByRole } = renderWithTheme(
        <Table onScroll={handleScroll}>
          <tbody />
        </Table>
      );

      fireEvent.scroll(getByRole('table'));
      expect(handleScroll).toHaveBeenCalledTimes(1);
    });

    it('renders Scrollbars after the scroll div in drawn mode', async () => {
      const originalMatchMedia = window.matchMedia;
      const originalSupports = CSS.supports;
      window.matchMedia = vi.fn(
        (query: string) =>
          ({
            matches: query === '(pointer: fine)',
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false
          }) as unknown as MediaQueryList
      ) as unknown as typeof window.matchMedia;
      CSS.supports = vi.fn(() => true) as unknown as typeof CSS.supports;

      try {
        const { container } = renderWithTheme(
          <Table scrollbars='drawn'>
            <tbody />
          </Table>
        );
        const wrapper = container.querySelector('.inset-surface') as HTMLElement;

        await waitFor(() => {
          expect(wrapper.children).toHaveLength(2);
        });

        const scroll = wrapper.children[0] as HTMLElement;
        const overlay = wrapper.children[1] as HTMLElement;

        expect(scroll).toHaveClass('overflow-auto', 'custom-scrollbar');
        expect(overlay).toHaveAttribute('aria-hidden', 'true');
        expect(overlay).toHaveClass(
          'pointer-events-none',
          'absolute',
          'inset-0',
          'z-10',
          'select-none'
        );
        expect(overlay.style.inset).toBe('2px');
      } finally {
        vi.restoreAllMocks();
        window.matchMedia = originalMatchMedia;
        CSS.supports = originalSupports;
      }
    });
  });

  describe('prop: stickyHeader', () => {
    it('makes TableHeadCell sticky top-0 z-[1]', () => {
      const { getByRole } = renderWithTheme(
        <Table stickyHeader>
          <thead>
            <tr>
              <TableHeadCell>Name</TableHeadCell>
            </tr>
          </thead>
        </Table>
      );

      expect(getByRole('columnheader', { name: 'Name' })).toHaveClass(
        'sticky',
        'top-0',
        'z-[1]'
      );
    });
  });

  describe('new props do not leak as DOM attributes', () => {
    it('does not render dense, stickyHeader, scrollbars or scrollRef', () => {
      const scrollRef = createRef<HTMLDivElement>();
      const { container, getByRole } = renderWithTheme(
        <Table
          dense
          stickyHeader
          scrollbars='native'
          scrollRef={scrollRef}
        />
      );
      const wrapper = container.querySelector('.inset-surface') as HTMLElement;
      const table = getByRole('table');

      for (const element of [table, wrapper]) {
        expect(element).not.toHaveAttribute('dense');
        expect(element).not.toHaveAttribute('stickyheader');
        expect(element).not.toHaveAttribute('scrollbars');
        expect(element).not.toHaveAttribute('scrollref');
      }
    });
  });
});
