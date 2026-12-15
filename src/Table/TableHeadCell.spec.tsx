import { fireEvent } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from '../../test/utils';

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
});
