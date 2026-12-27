import { fireEvent } from '@testing-library/react';
import React from 'react';
import { renderWithTheme } from '../../test/utils';

import { Table } from './Table';
import { TableRow } from './TableRow';

describe('<TableRow />', () => {
  function mountInTable(node: React.ReactNode) {
    const { container, getByTestId } = renderWithTheme(
      <table>
        <tbody>{node}</tbody>
      </table>
    );
    return {
      tr: container.querySelector('tbody')?.firstElementChild,
      getByTestId
    };
  }

  function mountInDenseTable(node: React.ReactNode) {
    const { container } = renderWithTheme(
      <Table dense>
        <tbody>{node}</tbody>
      </Table>
    );
    return {
      tr: container.querySelector('tbody')
        ?.firstElementChild as HTMLElement
    };
  }

  it('renders TableRow', () => {
    const { tr } = mountInTable(<TableRow />);
    expect(tr?.tagName).toBe('TR');
    expect(tr).toHaveClass('box-content');
  });

  it('renders children', () => {
    const children = <td data-testid='td' />;
    const { getByTestId } = mountInTable(<TableRow>{children}</TableRow>);
    expect(getByTestId('td')).toBeInTheDocument();
  });

  it('has the hover tokens', () => {
    const { tr } = mountInTable(<TableRow />);

    expect(tr).toHaveClass('hover:bg-hover-background');
    expect(tr).toHaveClass('hover:text-canvas-text-invert');
  });

  describe('dense table', () => {
    it('sets height and line-height to 24px through inline style', () => {
      const { tr } = mountInDenseTable(<TableRow />);

      expect(tr.style.height).toBe('24px');
      expect(tr.style.lineHeight).toBe('24px');
    });

    it('has no hover classes without selectable', () => {
      const { tr } = mountInDenseTable(<TableRow />);

      expect(tr).not.toHaveClass('hover:bg-hover-background');
      expect(tr).not.toHaveClass('hover:text-canvas-text-invert');
    });

    it('adds selectable hover and focus classes', () => {
      const { tr } = mountInDenseTable(<TableRow selectable />);

      expect(tr).toHaveClass(
        'hover:bg-hover-background',
        'hover:text-canvas-text-invert',
        'focus-visible:focus-outline'
      );
    });

    it('adds selected classes', () => {
      const { tr } = mountInDenseTable(<TableRow selected />);

      expect(tr).toHaveClass('bg-header-background', 'text-header-text');
    });

    it('does not leak selectable or selected as DOM attributes', () => {
      const { tr } = mountInDenseTable(<TableRow selectable selected />);

      expect(tr).not.toHaveAttribute('selectable');
      expect(tr).not.toHaveAttribute('selected');
    });

    it('keeps no tabindex or keyboard activation for a non-selectable row with onClick', () => {
      const handleClick = vi.fn();
      const { tr } = mountInDenseTable(<TableRow onClick={handleClick} />);

      expect(tr).not.toHaveAttribute('tabindex');
      fireEvent.keyDown(tr, { key: 'Enter' });
      fireEvent.keyDown(tr, { key: ' ' });
      expect(handleClick).not.toHaveBeenCalled();

      fireEvent.click(tr);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('defaults tabIndex to 0 for selectable rows with onClick', () => {
      const { tr } = mountInDenseTable(
        <TableRow selectable onClick={vi.fn()} />
      );

      expect(tr).toHaveAttribute('tabindex', '0');
    });

    it('lets an explicit tabIndex win', () => {
      const { tr } = mountInDenseTable(
        <TableRow selectable onClick={vi.fn()} tabIndex={-1} />
      );

      expect(tr).toHaveAttribute('tabindex', '-1');
    });

    it('activates selectable rows on Enter and Space, preventing default', () => {
      const handleClick = vi.fn();
      const { tr } = mountInDenseTable(
        <TableRow selectable onClick={handleClick} />
      );

      const enterNotCancelled = fireEvent.keyDown(tr, { key: 'Enter' });
      expect(handleClick).toHaveBeenCalledTimes(1);
      expect(enterNotCancelled).toBe(false);

      const spaceNotCancelled = fireEvent.keyDown(tr, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(2);
      expect(spaceNotCancelled).toBe(false);
    });

    it('leaves the keys of a control inside the row alone', () => {
      const handleClick = vi.fn();
      const { tr } = mountInDenseTable(
        <TableRow selectable onClick={handleClick}>
          <td>
            <button type='button'>open</button>
          </td>
        </TableRow>
      );
      const button = tr.querySelector('button') as HTMLButtonElement;

      const enterNotCancelled = fireEvent.keyDown(button, { key: 'Enter' });
      expect(enterNotCancelled).toBe(true);
      expect(handleClick).not.toHaveBeenCalled();
    });

    it('does not activate when a consumer onKeyDown prevents default', () => {
      const handleClick = vi.fn();
      const handleKeyDown = vi.fn((event: React.KeyboardEvent) =>
        event.preventDefault()
      );
      const { tr } = mountInDenseTable(
        <TableRow
          selectable
          onClick={handleClick}
          onKeyDown={handleKeyDown}
        />
      );

      fireEvent.keyDown(tr, { key: 'Enter' });
      fireEvent.keyDown(tr, { key: ' ' });
      expect(handleKeyDown).toHaveBeenCalledTimes(2);
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('default table', () => {
    it('keeps the 34px classes, always-on hover, and ignores selectable/selected', () => {
      const handleClick = vi.fn();
      const { tr } = mountInTable(
        <TableRow selectable selected onClick={handleClick} />
      );

      expect(tr).toHaveClass('h-[34px]', 'leading-[34px]');
      expect(tr).toHaveClass(
        'hover:bg-hover-background',
        'hover:text-canvas-text-invert'
      );
      expect(tr).not.toHaveClass('bg-header-background', 'text-header-text');
      expect(tr).not.toHaveClass('focus-visible:focus-outline');
      expect(tr?.style.height).toBe('');
      expect(tr).not.toHaveAttribute('tabindex');
      expect(tr).not.toHaveAttribute('selectable');
      expect(tr).not.toHaveAttribute('selected');
    });
  });
});
