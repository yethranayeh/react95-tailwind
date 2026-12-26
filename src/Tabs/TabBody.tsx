import React, { forwardRef, useContext, useRef } from 'react';

import { createBorderStyles, createBoxStyles, createScrollbars } from '../common';
import { cn } from '../common/utils';
import { Scrollbars } from '../Scrollbars';
import { CommonStyledProps } from '../types';

import TabFrameContext from './TabFrameContext';

type TabBodyProps = {
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

/*
 * The reference is `styled.div` with the box and border helpers and no role; the
 * port defaults the role to `tabpanel` and passes `id` and `aria-labelledby`
 * through untouched, so a panel can be linked to the generated tab ids. Every
 * consumer prop still wins, because the spread is last.
 *
 * Outside a TabFrame the render is exactly the reference's single div. Inside
 * a TabFrame the outer div is the non-scrolling frame (it keeps the role, id,
 * aria attributes, other props and the forwarded ref) and the children live in
 * an inner scroll div, so the frame, bevel and tabs stay put while overflowing
 * content scrolls. `flex-auto` (1 1 auto) with `min-h-0` lets an auto-height
 * parent size to content and a fixed-height parent give the frame the
 * remaining space.
 */
const TabBody = forwardRef<HTMLDivElement, TabBodyProps>(
  ({ children, className, role = 'tabpanel', ...otherProps }, ref) => {
    const frameContext = useContext(TabFrameContext);
    const scrollRef = useRef<HTMLDivElement>(null);

    if (frameContext === null) {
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

    return (
      <div
        className={cn(
          createBoxStyles(),
          createBorderStyles(),
          'relative block text-[1rem] flex-auto min-h-0 overflow-hidden p-0',
          className
        )}
        ref={ref}
        role={role}
        {...otherProps}
      >
        <div
          ref={scrollRef}
          className={cn(
            'h-full w-full overflow-auto p-[16px]',
            createScrollbars()
          )}
        >
          {children}
        </div>
        {frameContext.scrollbars === 'drawn' && <Scrollbars target={scrollRef} />}
      </div>
    );
  }
);

TabBody.displayName = 'TabBody';

export { TabBody, TabBodyProps };
