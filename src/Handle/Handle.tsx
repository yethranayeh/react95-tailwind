import React, { forwardRef } from 'react';

import { cn, getSize } from '../common/utils';
import { CommonStyledProps } from '../types';

type HandleProps = {
  size?: string | number;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

/*
 * The reference `styled.div`: `display: inline-block`, `box-sizing: border-box`,
 * 5px wide, `height: getSize(size)`, `borderLightest` top/left, `borderDark`
 * bottom/right and `background: theme.material`.
 */
const handleClasses = cn(
  'inline-block box-border w-[5px] bg-material',
  'border-t-2 border-l-2 border-b-2 border-r-2',
  'border-t-border-lightest border-l-border-lightest',
  'border-b-border-dark border-r-border-dark'
);

const Handle = forwardRef<HTMLDivElement, HandleProps>(
  ({ size = '100%', className, style, ...otherProps }: HandleProps, ref) => {
    return (
      <div
        aria-hidden='true'
        ref={ref}
        className={cn(handleClasses, className)}
        style={{ height: getSize(size), ...style }}
        {...otherProps}
      />
    );
  }
);

Handle.displayName = 'Handle';

export { Handle };
export type { HandleProps };
