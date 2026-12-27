import React, { forwardRef, useContext } from 'react';
import { cn, noOp } from '../common/utils';
import { CommonStyledProps } from '../types';
import TableContext from './TableContext';

type TableHeadCellProps = {
  children?: React.ReactNode;
  disabled?: boolean;
  sort?: 'asc' | 'desc' | null;
  numeric?: boolean;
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
      numeric = false,
      ...otherProps
    },
    ref
  ) {
    const { dense, stickyHeader } = useContext(TableContext);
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
          dense &&
            'px-[6px] text-left whitespace-nowrap focus-visible:outline-1 focus-visible:outline-dotted focus-visible:outline-border-darkest focus-visible:[outline-offset:-5px]',
          stickyHeader && 'sticky top-0 z-[1]',
          numeric && 'text-right tabular-nums',
          className
        )}
        {...otherProps}
      >
        {dense ? (
          <div
            className={cn(
              'flex min-w-0 items-center gap-[4px]',
              numeric && 'justify-end'
            )}
          >
            <span className='min-w-0 truncate'>{children}</span>
            {(sort === 'asc' || sort === 'desc') && (
              <span aria-hidden='true'>{sort === 'asc' ? '▲' : '▼'}</span>
            )}
          </div>
        ) : (
          <div>{children}</div>
        )}
      </th>
    );
  }
);

TableHeadCell.displayName = 'TableHeadCell';

export { TableHeadCell, TableHeadCellProps };
