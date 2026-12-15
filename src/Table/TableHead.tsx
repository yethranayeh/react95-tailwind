import React, { forwardRef } from 'react';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type TableHeadProps = {
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLTableSectionElement> &
  CommonStyledProps;

const TableHead = forwardRef<HTMLTableSectionElement, TableHeadProps>(
  function TableHead({ children, className, ...otherProps }, ref) {
    return (
      <thead
        ref={ref}
        className={cn('box-content table-header-group', className)}
        {...otherProps}
      >
        {children}
      </thead>
    );
  }
);

TableHead.displayName = 'TableHead';

export { TableHead, TableHeadProps };
