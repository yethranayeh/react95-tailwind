import React, { forwardRef } from 'react';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type WindowHeaderProps = {
  children?: React.ReactNode;
  active?: boolean;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

/*
 * `window-header` paints nothing; it is the scope for the unlayered
 * `.window-header .button-layer` rule in components.css, which is how the
 * reference's nested `StyledButton` rule reaches a header button.
 *
 * `box-content` because the reference sets `height: 33px` with no box-sizing of
 * its own (its reset sets none), so 33px is the content box and the 2px border
 * makes the header 37px tall.
 */
const windowHeaderClasses = cn(
  'box-content h-[33px] leading-[33px] pl-[0.25rem] pr-[3px] font-bold border-2 border-solid border-material window-header'
);

// TODO - should we add some aria label indicating if window is currently active?
const WindowHeader = forwardRef<HTMLDivElement, WindowHeaderProps>(
  function WindowHeader(
    { active = true, children, as: Component = 'div', className, ...otherProps },
    ref
  ) {
    return (
      <Component
        ref={ref}
        className={cn(
          windowHeaderClasses,
          active
            ? 'bg-header-background text-header-text'
            : 'bg-header-not-active-background text-header-not-active-text',
          className
        )}
        {...otherProps}
      >
        {children}
      </Component>
    );
  }
);

WindowHeader.displayName = 'WindowHeader';

export { WindowHeader };
export type { WindowHeaderProps };
