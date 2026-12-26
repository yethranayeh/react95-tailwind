import React, { forwardRef } from 'react';

import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type VisuallyHiddenProps = {
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLElement> &
  CommonStyledProps;

/*
 * Tailwind's `sr-only` replaces the portfolio's duplicated `.srOnly` rule and
 * works on `as='caption'` too: it is absolutely positioned 1x1 and out of table
 * layout flow.
 */
const VisuallyHidden = forwardRef<HTMLElement, VisuallyHiddenProps>(
  (
    { children, as: Component = 'span', className, ...otherProps },
    ref
  ) => {
    return (
      <Component ref={ref} className={cn('sr-only', className)} {...otherProps}>
        {children}
      </Component>
    );
  }
);

VisuallyHidden.displayName = 'VisuallyHidden';

export { VisuallyHidden };
export type { VisuallyHiddenProps };
