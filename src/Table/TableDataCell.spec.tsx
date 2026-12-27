import React from 'react';

import { renderWithTheme } from '../../test/utils';

import { Table } from './Table';
import { TableDataCell } from './TableDataCell';

describe('<TableDataCell />', () => {
  function mountInTable(node: React.ReactNode) {
    const { container, getByText } = renderWithTheme(
      <table>
        <tbody>
          <tr>{node}</tr>
        </tbody>
      </table>
    );
    return {
      td: container.querySelector('tr')?.firstElementChild,
      getByText
    };
  }

  function mountInDenseTable(node: React.ReactNode) {
    const { container } = renderWithTheme(
      <Table dense>
        <tbody>
          <tr>{node}</tr>
        </tbody>
      </Table>
    );
    return {
      td: container.querySelector('td') as HTMLElement
    };
  }

  it('renders TableDataCell', () => {
    const { td } = mountInTable(<TableDataCell />);
    expect(td?.tagName).toBe('TD');
    expect(td).toHaveClass('box-content');
  });

  it('renders children', () => {
    const { getByText } = mountInTable(<TableDataCell>children</TableDataCell>);
    expect(getByText('children')).toBeInTheDocument();
  });

  it('gives the cell px-[8px]', () => {
    const { td } = mountInTable(<TableDataCell />);

    expect(td).toHaveClass('px-[8px]');
  });

  it('adds right alignment and tabular numbers for numeric', () => {
    const { td } = mountInTable(<TableDataCell numeric />);

    expect(td).toHaveClass('text-right', 'tabular-nums');
  });

  it('adds dense cell classes inside a dense table', () => {
    const { td } = mountInDenseTable(<TableDataCell>cell</TableDataCell>);

    expect(td).toHaveClass(
      'px-[6px]',
      'whitespace-nowrap',
      'overflow-hidden',
      'text-ellipsis'
    );
  });

  it('adds no dense or numeric classes by default', () => {
    const { td } = mountInTable(<TableDataCell>cell</TableDataCell>);

    expect(td).not.toHaveClass(
      'px-[6px]',
      'whitespace-nowrap',
      'overflow-hidden',
      'text-ellipsis',
      'text-right',
      'tabular-nums'
    );
  });
});
