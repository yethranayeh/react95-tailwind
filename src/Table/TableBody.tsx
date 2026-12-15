import React, { forwardRef } from 'react';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type TableBodyProps = {
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLTableSectionElement> &
  CommonStyledProps;

const TableBody = forwardRef<HTMLTableSectionElement, TableBodyProps>(
  function TableBody({ children, className, ...otherProps }, ref) {
    return (
      <tbody
        ref={ref}
        className={cn(
          'box-content bg-canvas table-row-group overflow-y-auto [box-shadow:var(--shadow-inset-surface)]',
          className
        )}
        {...otherProps}
      >
        {children}
      </tbody>
    );
  }
);

TableBody.displayName = 'TableBody';

export { TableBody, TableBodyProps };
