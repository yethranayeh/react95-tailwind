import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { createInsetSurface, createScrollbars } from '../common';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type ScrollViewProps = {
  children?: React.ReactNode;
  shadow?: boolean;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const ScrollView = forwardRef<HTMLDivElement, ScrollViewProps>(
  (
    {
      children,
      shadow = true,
      className,
      style,
      tabIndex,
      role,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      ...otherProps
    },
    ref
  ) => {
    const contentRef = useRef<HTMLDivElement | null>(null);
    const [overflowing, setOverflowing] = useState(false);

    useEffect(() => {
      const element = contentRef.current;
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
    }, [children]);

    return (
      <div
        ref={ref}
        className={cn(createInsetSurface({ shadow }), className)}
        style={style}
        {...otherProps}
      >
        <div
          ref={contentRef}
          role={role}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          tabIndex={tabIndex ?? (overflowing ? 0 : undefined)}
          className={cn(
            'box-border h-full w-full p-[4px] overflow-auto',
            createScrollbars()
          )}
        >
          {children}
        </div>
      </div>
    );
  }
);

ScrollView.displayName = 'ScrollView';

export { ScrollView, ScrollViewProps };
