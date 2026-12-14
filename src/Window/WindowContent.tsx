import React, { forwardRef } from 'react';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type WindowContentProps = {
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

/*
 * `box-content` because the reference's 16px padding sits outside the auto
 * width (its reset declares no box-sizing); a `width` on the element would then
 * grow by its own padding, as it does in the reference.
 */
const windowContentClasses = cn('box-content p-[16px]');

const WindowContent = forwardRef<HTMLDivElement, WindowContentProps>(
  function WindowContent(
    { children, as: Component = 'div', className, ...otherProps },
    ref
  ) {
    return (
      <Component
        ref={ref}
        className={cn(windowContentClasses, className)}
        {...otherProps}
      >
        {children}
      </Component>
    );
  }
);

WindowContent.displayName = 'WindowContent';

export { WindowContent };
export type { WindowContentProps };
