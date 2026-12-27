import React, { forwardRef, useContext } from 'react';
import { cn } from '../common/utils';
import TableContext from './TableContext';
import { TABLE_DENSE_ROW_HEIGHT } from './constants';

type TableRowProps = {
  children?: React.ReactNode;
  selectable?: boolean;
  selected?: boolean;
} & React.HTMLAttributes<HTMLTableRowElement>;

const TableRow = forwardRef<HTMLTableRowElement, TableRowProps>(
  function TableRow(
    {
      children,
      className,
      selectable = false,
      selected = false,
      onClick,
      onKeyDown,
      tabIndex,
      style,
      ...otherProps
    },
    ref
  ) {
    const { dense } = useContext(TableContext);
    const isSelectable = dense && selectable;
    const interactive = isSelectable && onClick !== undefined;

    const handleKeyDown = (
      event: React.KeyboardEvent<HTMLTableRowElement>
    ) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (!interactive) return;
      // A button or link inside the row handles its own keys.
      if (event.target !== event.currentTarget) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.currentTarget.click();
    };

    const resolvedStyle = dense
      ? {
          height: `${TABLE_DENSE_ROW_HEIGHT}px`,
          lineHeight: `${TABLE_DENSE_ROW_HEIGHT}px`,
          ...style
        }
      : style;

    return (
      <tr
        ref={ref}
        className={
          dense
            ? cn(
                'box-content table-row align-middle outline-none text-canvas-text',
                isSelectable &&
                  'hover:bg-hover-background hover:text-canvas-text-invert focus-visible:focus-outline',
                selected && 'bg-header-background text-header-text',
                className
              )
            : cn(
                'box-content table-row h-[34px] leading-[34px] align-middle outline-none text-canvas-text hover:bg-hover-background hover:text-canvas-text-invert',
                className
              )
        }
        style={resolvedStyle}
        onClick={onClick}
        onKeyDown={isSelectable ? handleKeyDown : onKeyDown}
        tabIndex={interactive ? (tabIndex ?? 0) : tabIndex}
        {...otherProps}
      >
        {children}
      </tr>
    );
  }
);

TableRow.displayName = 'TableRow';

export { TableRow, TableRowProps };
