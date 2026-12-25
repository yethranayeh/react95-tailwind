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
  'box-content h-[33px] leading-[33px] pl-[0.25rem] pr-[3px] font-bold border-2 border-solid border-material window-header select-none'
);

/*
 * The title bar's paint. `theme.headerBackground` is a `linear-gradient` in most
 * themes and a flat colour in the rest, and the reference paints the token with the
 * `background` shorthand, which takes either. A single background utility cannot:
 * `background-color` ignores a gradient value and `background-image` ignores a
 * colour, both are invalid at computed-value time, and the property then keeps its
 * initial value (`transparent` / `none`) -- which is exactly the pair the shorthand
 * produces for the form the token is not. So the same token feeds both utilities and
 * precisely one of them paints. Without the image half the header is unpainted on
 * every gradient theme, because `bg-header-background` is a colour utility.
 */
const headerActivePaint = cn(
  'bg-header-background bg-[image:var(--t-header-background)] text-header-text'
);
const headerInactivePaint = cn(
  'bg-header-not-active-background bg-[image:var(--t-header-not-active-background)] text-header-not-active-text'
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
          active ? headerActivePaint : headerInactivePaint,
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
