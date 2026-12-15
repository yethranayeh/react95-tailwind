import React, { forwardRef } from 'react';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type TableDataCellProps = {
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLTableCellElement> &
  CommonStyledProps;

const TableDataCell = forwardRef<HTMLTableCellElement, TableDataCellProps>(
  function TableDataCell({ children, className, ...otherProps }, ref) {
    return (
      <td ref={ref} className={cn('box-content px-[8px]', className)} {...otherProps}>
        {children}
      </td>
    );
  }
);

TableDataCell.displayName = 'TableDataCell';

export { TableDataCell, TableDataCellProps };
