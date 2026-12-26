import React, { forwardRef, useMemo } from 'react';

import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

import TabFrameContext from './TabFrameContext';

type TabFrameProps = {
  children?: React.ReactNode;
  /**
   * 'native' lets the inner scroll div paint the browser scrollbar (styled by
   * CSS where supported). 'drawn' is opt-in, like ScrollView, and overlays the
   * library's Scrollbars on the inner scroll div.
   */
  scrollbars?: 'native' | 'drawn';
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

/*
 * Layout and scrollbars only, never selection: the frame is a flex column that
 * fills its parent, `Tabs` inside it stops shrinking, and `TabBody` inside it
 * becomes a non-scrolling frame around an inner scroll div. The frame is
 * additive: outside it, `Tabs` and `TabBody` render exactly as before.
 */
const TabFrame = forwardRef<HTMLDivElement, TabFrameProps>(
  (
    {
      children,
      className,
      scrollbars = 'native',
      as: Component = 'div',
      ...otherProps
    },
    ref
  ) => {
    const contextValue = useMemo(() => ({ scrollbars }), [scrollbars]);

    return (
      <TabFrameContext.Provider value={contextValue}>
        <Component
          ref={ref}
          className={cn('flex h-full min-h-0 flex-auto flex-col', className)}
          {...otherProps}
        >
          {children}
        </Component>
      </TabFrameContext.Provider>
    );
  }
);

TabFrame.displayName = 'TabFrame';

export { TabFrame, TabFrameProps };
