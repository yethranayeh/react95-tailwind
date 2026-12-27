import React, { forwardRef, useContext } from 'react';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';
import TableContext from './TableContext';

type TableDataCellProps = {
  children?: React.ReactNode;
  numeric?: boolean;
} & React.HTMLAttributes<HTMLTableCellElement> &
  CommonStyledProps;

const TableDataCell = forwardRef<HTMLTableCellElement, TableDataCellProps>(
  function TableDataCell(
    { children, className, numeric = false, ...otherProps },
    ref
  ) {
    const { dense } = useContext(TableContext);
    return (
      <td
        ref={ref}
        className={cn(
          'box-content px-[8px]',
          dense &&
            'px-[6px] whitespace-nowrap overflow-hidden text-ellipsis',
          numeric && 'text-right tabular-nums',
          className
        )}
        {...otherProps}
      >
        {children}
      </td>
    );
  }
);

TableDataCell.displayName = 'TableDataCell';

export { TableDataCell, TableDataCellProps };
