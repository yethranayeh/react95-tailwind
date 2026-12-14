import React, { forwardRef } from 'react';
import { cn } from '../common/utils';

type TableRowProps = {
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLTableRowElement>;

const TableRow = forwardRef<HTMLTableRowElement, TableRowProps>(
  function TableRow({ children, className, ...otherProps }, ref) {
    return (
      <tr
        ref={ref}
        className={cn(
          'box-content table-row h-[34px] leading-[34px] align-middle outline-none text-canvas-text hover:bg-hover-background hover:text-canvas-text-invert',
          className
        )}
        {...otherProps}
      >
        {children}
      </tr>
    );
  }
);

TableRow.displayName = 'TableRow';

export { TableRow, TableRowProps };
