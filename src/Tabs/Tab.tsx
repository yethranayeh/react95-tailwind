import React, { forwardRef, useContext, useRef } from 'react';

import { createBorderStyles, createBoxStyles } from '../common';
import useForkRef from '../common/hooks/useForkRef';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

import TabsContext from './TabsContext';

type TabProps = {
  children?: React.ReactNode;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onClick?: (value: any, event: React.MouseEvent<HTMLButtonElement>) => void;
  selected?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value?: any;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'value'> &
  CommonStyledProps;

/*
 * The reference's StyledTab: `createBoxStyles()` and `createBorderStyles()`, then
 * its own declarations. Base and selected are two exclusive sets rather than a
 * base plus overrides, because both would land in the utilities layer, where
 * Tailwind's output order decides the winner, not the order in `cn`.
 *
 * `before:box-content` restores the reference's box model for the 6px strip: it
 * declares no `box-sizing`, so its `calc(100% - 4px)` width is measured
 * content-box, while the fork's base layer makes every pseudo-element
 * border-box.
 *
 * The focus ring is the reference's `&:focus:after, &:active:after`, spelled out
 * as utilities instead of the `focus-outline` class because the reference then
 * sets `outline-offset: -6px` over that helper's `-4px`.
 */
const tabClasses = ({
  isMultiRow,
  selected
}: {
  isMultiRow: boolean;
  selected: boolean;
}) =>
  cn(
    createBoxStyles(),
    createBorderStyles(),
    'relative inline-flex items-center justify-center text-[1rem] leading-[36px]',
    '[border-bottom:none] rounded-t-[5px] cursor-default select-none [font-family:inherit]',
    'before:absolute before:bottom-[-4px] before:left-[2px] before:box-content',
    'before:h-[6px] before:w-[calc(100%_-_4px)] before:bg-material',
    'focus:after:absolute focus:after:top-0 focus:after:left-0 focus:after:h-full focus:after:w-full',
    'focus:after:outline-2 focus:after:outline-dotted focus:after:outline-material-text',
    'focus:after:outline-offset-[-6px]',
    'active:after:absolute active:after:top-0 active:after:left-0 active:after:h-full active:after:w-full',
    'active:after:outline-2 active:after:outline-dotted active:after:outline-material-text',
    'active:after:outline-offset-[-6px]',
    /*
     * In multi-row mode every tab grows, and the last tab of a row closes the
     * row's frame with a `borderDark` edge on its strip. `last:` is the
     * reference's `button:last-child`.
     */
    isMultiRow && 'grow last:before:border-r-2 last:before:border-border-dark',
    selected
      ? 'z-[1] h-[40px] -top-1 m-0 mb-[-6px] px-4 py-0 ml-[-8px] mr-[-8px] last:mr-0'
      : 'h-[36px] px-2 py-0 m-0 mb-[-2px]'
  );

const Tab = forwardRef<HTMLButtonElement, TabProps>(
  (
    {
      children,
      className,
      disabled,
      onClick,
      onFocus,
      selected = false,
      value,
      ...otherProps
    },
    ref
  ) => {
    const context = useContext(TabsContext);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const handleRef = useForkRef(ref, buttonRef);

    /*
     * Roving tabindex, owned by Tabs: the tab whose DOM node is the context's
     * focused tab is the only one in the tab order, every other enabled tab is
     * -1, and a disabled tab carries no `tabIndex` at all. Outside a Tabs the
     * context is null and the attribute is left out entirely, which keeps a
     * standalone tab's DOM identical to the reference's. Until the list has
     * picked a tab (the render before its first layout effect) every tab is -1,
     * so no two tabs are ever in the tab order at once.
     */
    const tabIndex =
      context === null || disabled
        ? undefined
        : context.focusedTab !== null && context.focusedTab === buttonRef.current
          ? 0
          : -1;

    const handleFocus = (event: React.FocusEvent<HTMLButtonElement>) => {
      onFocus?.(event);
      if (event.defaultPrevented) return;
      context?.setFocusedTab(event.currentTarget);
    };

    return (
      <button
        aria-selected={selected}
        className={cn(
          tabClasses({ isMultiRow: context?.isMultiRow ?? false, selected }),
          className
        )}
        disabled={disabled}
        onClick={event => onClick?.(value, event)}
        onFocus={handleFocus}
        ref={handleRef}
        role='tab'
        tabIndex={tabIndex}
        {...otherProps}
      >
        {children}
      </button>
    );
  }
);

Tab.displayName = 'Tab';

export { Tab, TabProps };
