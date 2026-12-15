import React, { forwardRef } from 'react';
import { createInsetSurface } from '../common';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type TableProps = {
  children?: React.ReactNode;
} & React.TableHTMLAttributes<HTMLTableElement> &
  CommonStyledProps;

const Table = forwardRef<HTMLTableElement, TableProps>(
  ({ children, className, ...otherProps }, ref) => {
    return (
      <div className={createInsetSurface({ shadow: false })}>
        <table
          ref={ref}
          className={cn(
            'table w-full border-collapse border-spacing-0 text-[1rem]',
            className
          )}
          {...otherProps}
        >
          {children}
        </table>
      </div>
    );
  }
);

Table.displayName = 'Table';

export * from './TableBody';
export * from './TableDataCell';
export * from './TableHead';
export * from './TableHeadCell';
export * from './TableRow';

export { Table, TableProps };
