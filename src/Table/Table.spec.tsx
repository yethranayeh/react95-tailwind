import React, { createRef } from 'react';

import { renderWithTheme } from '../../test/utils';

import { Table } from './Table';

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
});
