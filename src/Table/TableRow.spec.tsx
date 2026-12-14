import React from 'react';
import { renderWithTheme } from '../../test/utils';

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
});
