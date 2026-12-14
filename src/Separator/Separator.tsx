import React, { forwardRef } from 'react';

import { cn, getSize } from '../common/utils';
import { CommonStyledProps, Orientation } from '../types';

type SeparatorProps = {
  size?: string | number;
  orientation?: Orientation;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

/*
 * The reference `styled.div` sets no `box-sizing`, so it computes content-box;
 * `box-content` restores that against preflight. A horizontal separator has the
 * `borderDark` top and `borderLightest` bottom; a vertical one has `borderDark`
 * left and `borderLightest` right. `margin` is 0 by reference and by preflight.
 */
const separatorClasses = (orientation: Orientation) =>
  cn(
    'box-content',
    orientation === 'vertical'
      ? 'border-l-2 border-r-2 border-l-border-dark border-r-border-lightest'
      : 'border-t-2 border-b-2 border-t-border-dark border-b-border-lightest'
  );

const Separator = forwardRef<HTMLDivElement, SeparatorProps>(
  (
    {
      size = '100%',
      orientation = 'horizontal',
      className,
      style,
      ...otherProps
    },
    ref
  ) => {
    const dimension = orientation === 'vertical' ? 'height' : 'width';

    return (
      <div
        ref={ref}
        role='separator'
        aria-orientation={orientation}
        className={cn(separatorClasses(orientation), className)}
        style={{ [dimension]: getSize(size), ...style }}
        {...otherProps}
      />
    );
  }
);

Separator.displayName = 'Separator';

export { Separator };
export type { SeparatorProps };
