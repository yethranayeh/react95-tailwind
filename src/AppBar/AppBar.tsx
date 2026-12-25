import React, { forwardRef } from 'react';

import {
  createBorderStyles,
  createBoxStyles,
  selectableFieldClasses
} from '../common';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type AppBarProps = {
  children: React.ReactNode;
  /** @deprecated Use `position` instead */
  fixed?: boolean;
  position?: React.CSSProperties['position'];
} & React.HTMLAttributes<HTMLElement> &
  CommonStyledProps;

/*
 * `createBoxStyles()` carries `inline-block`; placing it before `flex` lets
 * tailwind-merge drop it so the header is a column flex container.
 */
const appBarClasses = cn(
  createBorderStyles(),
  createBoxStyles(),
  'top-0 right-0 left-auto flex w-full flex-col select-none',
  selectableFieldClasses
);

const AppBar = forwardRef<HTMLElement, AppBarProps>(
  (
    {
      children,
      className,
      fixed = true,
      position = 'fixed',
      style,
      ...otherProps
    },
    ref
  ) => {
    const resolvedPosition = fixed === false ? 'absolute' : position;

    return (
      <header
        ref={ref}
        className={cn(appBarClasses, className)}
        style={{ position: resolvedPosition, ...style }}
        {...otherProps}
      >
        {children}
      </header>
    );
  }
);

AppBar.displayName = 'AppBar';

export { AppBar, AppBarProps };
