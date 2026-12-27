import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { createInsetSurface, createScrollbars } from '../common';
import useForkRef from '../common/hooks/useForkRef';
import { cn } from '../common/utils';
import { Scrollbars } from '../Scrollbars';
import { CommonStyledProps } from '../types';
import TableContext from './TableContext';

type TableProps = {
  children?: React.ReactNode;
  dense?: boolean;
  stickyHeader?: boolean;
  scrollbars?: 'none' | 'native' | 'drawn';
  scrollRef?: React.Ref<HTMLDivElement>;
} & React.TableHTMLAttributes<HTMLTableElement> &
  CommonStyledProps;

const Table = forwardRef<HTMLTableElement, TableProps>(
  (
    {
      children,
      className,
      dense = false,
      stickyHeader = false,
      scrollbars = 'none',
      scrollRef,
      onScroll,
      ...otherProps
    },
    ref
  ) => {
    const scrollMode = scrollbars !== 'none';
    const internalScrollRef = useRef<HTMLDivElement | null>(null);
    const handleScrollRef = useForkRef<HTMLDivElement>(
      scrollRef as
        | React.RefCallback<HTMLDivElement>
        | React.MutableRefObject<HTMLDivElement>
        | null,
      internalScrollRef as React.MutableRefObject<HTMLDivElement>
    );
    const [overflowing, setOverflowing] = useState(false);

    useEffect(() => {
      if (scrollbars === 'none') {
        setOverflowing(false);
        return;
      }
      const element = internalScrollRef.current;
      if (element === null) return;

      const measure = () => {
        const overflows =
          element.scrollHeight > element.clientHeight ||
          element.scrollWidth > element.clientWidth;
        setOverflowing(overflows);
      };

      measure();

      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      return () => observer.disconnect();
    }, [scrollbars, children]);

    const contextValue = useMemo(
      () => ({ dense, stickyHeader }),
      [dense, stickyHeader]
    );

    const table = (
      <table
        ref={ref}
        className={cn(
          'table w-full border-collapse border-spacing-0 text-[1rem]',
          dense && 'table-fixed text-[12px]',
          className
        )}
        {...otherProps}
        onScroll={scrollMode ? undefined : onScroll}
      >
        {children}
      </table>
    );

    if (!scrollMode) {
      return (
        <TableContext.Provider value={contextValue}>
          <div className={createInsetSurface({ shadow: false })}>{table}</div>
        </TableContext.Provider>
      );
    }

    return (
      <TableContext.Provider value={contextValue}>
        <div
          className={cn(
            createInsetSurface({ shadow: false }),
            'flex h-full min-h-0 min-w-0 flex-auto flex-col'
          )}
        >
          <div
            ref={handleScrollRef}
            tabIndex={overflowing ? 0 : undefined}
            onScroll={
              onScroll as unknown as
                | React.UIEventHandler<HTMLDivElement>
                | undefined
            }
            className={cn(
              'box-border h-full w-full overflow-auto',
              createScrollbars()
            )}
          >
            {table}
          </div>
          {scrollbars === 'drawn' && (
            <Scrollbars target={internalScrollRef} style={{ inset: 2 }} />
          )}
        </div>
      </TableContext.Provider>
    );
  }
);

Table.displayName = 'Table';

export * from './TableBody';
export * from './TableDataCell';
export * from './TableHead';
export * from './TableHeadCell';
export * from './TableRow';
export { TABLE_DENSE_ROW_HEIGHT } from './constants';

export { Table, TableProps };
