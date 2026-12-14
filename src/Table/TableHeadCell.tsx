import React, { forwardRef } from 'react';
import { cn, noOp } from '../common/utils';
import { CommonStyledProps } from '../types';

type TableHeadCellProps = {
  children?: React.ReactNode;
  disabled?: boolean;
  sort?: 'asc' | 'desc' | null;
} & React.TdHTMLAttributes<HTMLTableCellElement> &
  CommonStyledProps;

const TableHeadCell = forwardRef<HTMLTableCellElement, TableHeadCellProps>(
  function TableHeadCell(
    {
      disabled = false,
      children,
      className,
      onClick,
      onKeyDown,
      onTouchStart = noOp,
      sort,
      tabIndex,
      ...otherProps
    },
    ref
  ) {
    const ariaSort =
      sort === 'asc' ? 'ascending' : sort === 'desc' ? 'descending' : undefined;
    const interactive = !disabled && onClick !== undefined;

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTableCellElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (!interactive) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.currentTarget.click();
    };

    return (
      <th
        aria-disabled={disabled}
        aria-sort={ariaSort}
        onClick={disabled ? undefined : onClick}
        onKeyDown={handleKeyDown}
        onTouchStart={disabled ? undefined : onTouchStart}
        ref={ref}
        tabIndex={tabIndex ?? (interactive ? 0 : undefined)}
        className={cn(
          'relative box-content table-cell px-[8px] [vertical-align:inherit] bg-material cursor-default select-none text-material-text table-head-cell',
          disabled && 'text-disabled table-head-cell-disabled',
          className
        )}
        {...otherProps}
      >
        <div>{children}</div>
      </th>
    );
  }
);

TableHeadCell.displayName = 'TableHeadCell';

export { TableHeadCell, TableHeadCellProps };
