import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { createInsetSurface, createScrollbars } from '../common';
import { cn } from '../common/utils';
import { Scrollbars } from '../Scrollbars';
import { CommonStyledProps } from '../types';

type ScrollViewProps = {
  children?: React.ReactNode;
  shadow?: boolean;
  /**
   * 'native' keeps the browser's scrollbar (styled by CSS where supported).
   * 'drawn' renders the JS Win95 scrollbars overlay where Firefox needs them.
   */
  scrollbars?: 'native' | 'drawn';
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const ScrollView = forwardRef<HTMLDivElement, ScrollViewProps>(
  (
    {
      children,
      shadow = true,
      scrollbars = 'native',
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

    // The wrapper is already positioned by the library's own classes
    // (.inset-surface); no app positioning or extra class needed.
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
        {scrollbars === 'drawn' && (
          // inset-surface adds border 2 + padding 2; the overlay sits relative
          // to the root's padding box, the region in the content box.
          <Scrollbars target={contentRef} variant='default' style={{ inset: 2 }} />
        )}
      </div>
    );
  }
);

ScrollView.displayName = 'ScrollView';

export { ScrollView, ScrollViewProps };
