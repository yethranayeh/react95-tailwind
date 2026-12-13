import React, { forwardRef } from 'react';

import { createBorderStyles, createBoxStyles } from '../common';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type TabBodyProps = {
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

/*
 * The reference is `styled.div` with the box and border helpers and no role; the
 * port defaults the role to `tabpanel` and passes `id` and `aria-labelledby`
 * through untouched, so a panel can be linked to the generated tab ids. Every
 * consumer prop still wins, because the spread is last.
 */
const TabBody = forwardRef<HTMLDivElement, TabBodyProps>(
  ({ children, className, role = 'tabpanel', ...otherProps }, ref) => {
    return (
      <div
        className={cn(
          createBoxStyles(),
          createBorderStyles(),
          'relative block h-full p-[16px] text-[1rem]',
          className
        )}
        ref={ref}
        role={role}
        {...otherProps}
      >
        {children}
      </div>
    );
  }
);

TabBody.displayName = 'TabBody';

export { TabBody, TabBodyProps };
