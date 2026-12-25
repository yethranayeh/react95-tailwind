import React, { forwardRef, useContext, useRef } from 'react';

import { createDisabledTextStyles } from '../common';
import useForkRef from '../common/hooks/useForkRef';
import { cn } from '../common/utils';
import { CommonStyledProps, Sizes } from '../types';

import MenuListContext from './MenuListContext';

type MenuListItemProps = {
  disabled?: boolean;
  square?: boolean;
  primary?: boolean;
  size?: Sizes;
} & React.HTMLAttributes<HTMLLIElement> &
  CommonStyledProps;

/*
 * The reference's `blockSizes[size]` for height, line-height and (square only)
 * width. Spelled out because Tailwind only sees static class strings, so the map
 * cannot be built from `blockSizes`; sm, md and lg are its 28px, 36px and 44px.
 */
const sizeClasses: Record<Sizes, { box: string; square: string }> = {
  sm: { box: 'h-[28px] leading-[28px]', square: 'w-[28px]' },
  md: { box: 'h-[36px] leading-[36px]', square: 'w-[36px]' },
  lg: { box: 'h-[44px] leading-[44px]', square: 'w-[44px]' }
};

/*
 * The disabled colour is `.text-disabled` (the reference's
 * `createDisabledTextStyles()`), which lives in `@layer components`: adding
 * `text-material-text` in that state would beat it, so the enabled and disabled
 * states share no colour or hover class.
 */
const itemClasses = ({
  disabled,
  primary,
  size,
  square
}: {
  disabled: boolean;
  primary: boolean;
  size: Sizes;
  square: boolean;
}) =>
  cn(
    'menu-list-item box-border flex items-center relative select-none',
    'px-2 text-[1rem] text-center whitespace-nowrap',
    sizeClasses[size].box,
    square
      ? cn(sizeClasses[size].square, 'justify-around')
      : 'w-auto justify-between',
    primary ? 'font-bold' : 'font-normal',
    disabled
      ? cn('pointer-events-none', createDisabledTextStyles())
      : cn(
          'pointer-events-auto text-material-text',
          'hover:text-material-text-invert hover:bg-hover-background',
          'hover:cursor-default'
        )
  );

/*
 * The reference is `styled.li`; `as` is not supported because the port pins
 * `li[role="menuitem"]`, the element the list's keyboard model looks for.
 *
 * The roving tabindex replaces the reference's commented-out attempt: the active
 * item of the surrounding MenuList is `tabIndex` 0, every other enabled item is
 * -1, and a disabled item has no `tabIndex` at all. Outside a MenuList an enabled
 * item is -1, which is what that commented-out code chose.
 */
const MenuListItem = forwardRef<HTMLLIElement, MenuListItemProps>(
  (
    {
      children,
      className,
      disabled,
      onClick,
      primary = false,
      size = 'lg',
      square = false,
      ...otherProps
    },
    ref
  ) => {
    const context = useContext(MenuListContext);
    const itemRef = useRef<HTMLLIElement>(null);
    const handleRef = useForkRef(ref, itemRef);

    let tabIndex: number | undefined;
    if (!disabled) {
      tabIndex =
        context !== null &&
        context.activeItem !== null &&
        context.activeItem === itemRef.current
          ? 0
          : -1;
    }

    return (
      <li
        ref={handleRef}
        role='menuitem'
        aria-disabled={disabled}
        tabIndex={tabIndex}
        onClick={disabled ? undefined : onClick}
        className={cn(
          itemClasses({ disabled: Boolean(disabled), primary, size, square }),
          className
        )}
        {...otherProps}
      >
        {children}
      </li>
    );
  }
);

MenuListItem.displayName = 'MenuListItem';

export { MenuListItem };
export type { MenuListItemProps };
