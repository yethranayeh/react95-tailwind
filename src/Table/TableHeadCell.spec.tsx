import { fireEvent } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from '../../test/utils';

import { Table } from './Table';
import { TableHeadCell } from './TableHeadCell';

describe('<TableHeadCell />', () => {
  function mountInTable(node: React.ReactNode) {
    const { container, getByText } = renderWithTheme(
      <table>
        <thead>
          <tr>{node}</tr>
        </thead>
      </table>
    );
    return {
      th: container.querySelector('tr')?.firstElementChild as HTMLElement,
      getByText
    };
  }

  function mountInDenseTable(
    node: React.ReactNode,
    tableProps: { stickyHeader?: boolean } = {}
  ) {
    const utils = renderWithTheme(
      <Table dense {...tableProps}>
        <thead>
          <tr>{node}</tr>
        </thead>
      </Table>
    );
    return {
      ...utils,
      th: utils.container.querySelector('th') as HTMLElement
    };
  }

  it('renders TableHeadCell', () => {
    const { th } = mountInTable(<TableHeadCell />);
    expect(th?.tagName).toBe('TH');
    expect(th).toHaveClass('box-content');
  });

  it('renders children', () => {
    const { getByText } = mountInTable(<TableHeadCell>children</TableHeadCell>);
    expect(getByText('children')).toBeInTheDocument();
  });

  describe('prop: sort', () => {
    it('should render without aria-sort attribute by default', () => {
      const { th } = mountInTable(<TableHeadCell />);
      expect(th).not.toHaveAttribute('aria-sort');
    });

    it('should render aria-sort="ascending" when prop sort="asc" provided', () => {
      const { th } = mountInTable(<TableHeadCell sort='asc' />);
      expect(th).toHaveAttribute('aria-sort', 'ascending');
    });

    it('should render aria-sort="descending" when prop sort="desc" provided', () => {
      const { th } = mountInTable(<TableHeadCell sort='desc' />);
      expect(th).toHaveAttribute('aria-sort', 'descending');
    });

    it('should render no aria-sort when sort is null', () => {
      const { th } = mountInTable(<TableHeadCell sort={null} />);
      expect(th).not.toHaveAttribute('aria-sort');
    });
  });

  describe('prop: disabled', () => {
    it('should disable th element', () => {
      const handleChange = vi.fn();

      const { th } = mountInTable(
        <TableHeadCell disabled onChange={handleChange} />
      );
      expect(th).toHaveAttribute('aria-disabled', 'true');

      th?.click?.();
      expect(handleChange).not.toHaveBeenCalled();
    });

    it('does not click or activate with a keyboard when disabled', () => {
      const handleClick = vi.fn();
      const { th } = mountInTable(
        <TableHeadCell disabled onClick={handleClick} />
      );

      fireEvent.click(th);
      fireEvent.keyDown(th, { key: 'Enter' });
      fireEvent.keyDown(th, { key: ' ' });

      expect(handleClick).not.toHaveBeenCalled();
      expect(th).not.toHaveAttribute('tabindex');
    });
  });

  describe('keyboard activation', () => {
    it('defaults to tabIndex 0 with onClick', () => {
      const { th } = mountInTable(<TableHeadCell onClick={vi.fn()} />);

      expect(th).toHaveAttribute('tabindex', '0');
    });

    it('has no default tabIndex without onClick', () => {
      const { th } = mountInTable(<TableHeadCell />);

      expect(th).not.toHaveAttribute('tabindex');
    });

    it('lets an explicit tabIndex win', () => {
      const { th } = mountInTable(
        <TableHeadCell onClick={vi.fn()} tabIndex={-1} />
      );

      expect(th).toHaveAttribute('tabindex', '-1');
    });

    it('calls onClick on Enter and Space, preventing default', () => {
      const handleClick = vi.fn();
      const { th } = mountInTable(<TableHeadCell onClick={handleClick} />);

      fireEvent.keyDown(th, { key: 'Enter' });
      expect(handleClick).toHaveBeenCalledTimes(1);

      const notCancelled = fireEvent.keyDown(th, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(2);
      expect(notCancelled).toBe(false);
    });

    it('does not activate when a consumer onKeyDown prevents default', () => {
      const handleClick = vi.fn();
      const handleKeyDown = vi.fn((event: React.KeyboardEvent) =>
        event.preventDefault()
      );
      const { th } = mountInTable(
        <TableHeadCell onClick={handleClick} onKeyDown={handleKeyDown} />
      );

      fireEvent.keyDown(th, { key: 'Enter' });
      fireEvent.keyDown(th, { key: ' ' });

      expect(handleKeyDown).toHaveBeenCalledTimes(2);
      expect(handleClick).not.toHaveBeenCalled();
    });

    it('ignores other keys', () => {
      const handleClick = vi.fn();
      const { th } = mountInTable(<TableHeadCell onClick={handleClick} />);

      fireEvent.keyDown(th, { key: 'Escape' });

      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('dense table', () => {
    it('renders a hidden asc arrow while keeping the label as the accessible name', () => {
      const { getByRole } = mountInDenseTable(
        <TableHeadCell sort='asc'>Name</TableHeadCell>
      );
      const th = getByRole('columnheader', { name: 'Name' });

      expect(th).toHaveAttribute('aria-sort', 'ascending');
      const arrow = th.querySelector('span[aria-hidden="true"]');

      expect(arrow).not.toBeNull();
      expect(arrow?.textContent).toBe('▲');
    });

    it('renders a hidden desc arrow while keeping the label as the accessible name', () => {
      const { getByRole } = mountInDenseTable(
        <TableHeadCell sort='desc'>Name</TableHeadCell>
      );
      const th = getByRole('columnheader', { name: 'Name' });

      expect(th).toHaveAttribute('aria-sort', 'descending');
      const arrow = th.querySelector('span[aria-hidden="true"]');

      expect(arrow).not.toBeNull();
      expect(arrow?.textContent).toBe('▼');
    });

    it('renders no arrow and the old structure outside a dense table', () => {
      const { th } = mountInTable(
        <TableHeadCell sort='asc'>Name</TableHeadCell>
      );

      expect(th).toHaveAttribute('aria-sort', 'ascending');
      expect(th.textContent).toBe('Name');
      expect(th.querySelector('span')).toBeNull();
      expect(th.firstElementChild?.outerHTML).toBe('<div>Name</div>');
    });

    it('still draws the arrow for a disabled dense sortable cell', () => {
      const { th } = mountInDenseTable(
        <TableHeadCell disabled sort='asc'>
          Name
        </TableHeadCell>
      );

      expect(th).toHaveAttribute('aria-disabled', 'true');
      expect(th.querySelector('span[aria-hidden="true"]')?.textContent).toBe(
        '▲'
      );
    });

    it('adds dense padding and layout classes', () => {
      const { th } = mountInDenseTable(
        <TableHeadCell>Name</TableHeadCell>
      );

      expect(th).toHaveClass('px-[6px]', 'text-left', 'whitespace-nowrap');
      expect(th.firstElementChild).toHaveClass(
        'flex',
        'min-w-0',
        'items-center',
        'gap-[4px]'
      );
    });

    it('aligns numeric cells right with tabular numbers and justify-end', () => {
      const { th } = mountInDenseTable(
        <TableHeadCell numeric>Amount</TableHeadCell>
      );

      expect(th).toHaveClass('text-right', 'tabular-nums');
      expect(th.firstElementChild).toHaveClass('justify-end');
    });

    it('adds sticky classes with stickyHeader', () => {
      const { th } = mountInDenseTable(
        <TableHeadCell>Name</TableHeadCell>,
        { stickyHeader: true }
      );

      expect(th).toHaveClass('sticky', 'top-0', 'z-[1]');
    });

    it('activates onClick with Enter and Space inside a dense table', () => {
      const handleClick = vi.fn();
      const { th } = mountInDenseTable(
        <TableHeadCell onClick={handleClick}>Name</TableHeadCell>
      );

      const enterNotCancelled = fireEvent.keyDown(th, { key: 'Enter' });
      expect(handleClick).toHaveBeenCalledTimes(1);
      expect(enterNotCancelled).toBe(false);

      const spaceNotCancelled = fireEvent.keyDown(th, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(2);
      expect(spaceNotCancelled).toBe(false);
    });

    it('does not activate a disabled cell and respects a consumer onKeyDown', () => {
      const disabledClick = vi.fn();
      const disabled = mountInDenseTable(
        <TableHeadCell disabled onClick={disabledClick}>
          Name
        </TableHeadCell>
      );

      fireEvent.keyDown(disabled.th, { key: 'Enter' });
      fireEvent.keyDown(disabled.th, { key: ' ' });
      expect(disabledClick).not.toHaveBeenCalled();

      const handleClick = vi.fn();
      const handleKeyDown = vi.fn((event: React.KeyboardEvent) =>
        event.preventDefault()
      );
      const { th } = mountInDenseTable(
        <TableHeadCell onClick={handleClick} onKeyDown={handleKeyDown}>
          Name
        </TableHeadCell>
      );

      fireEvent.keyDown(th, { key: 'Enter' });
      fireEvent.keyDown(th, { key: ' ' });
      expect(handleKeyDown).toHaveBeenCalledTimes(2);
      expect(handleClick).not.toHaveBeenCalled();
    });
  });
});
