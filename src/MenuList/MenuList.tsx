import React, {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import { createBorderStyles, createBoxStyles } from '../common';
import useForkRef from '../common/hooks/useForkRef';
import { cn, KEYBOARD_KEY_CODES } from '../common/utils';
import { CommonStyledProps } from '../types';

import MenuListContext from './MenuListContext';

type MenuListProps = React.HTMLAttributes<HTMLUListElement> & {
  fullWidth?: boolean;
  shadow?: boolean;
  inline?: boolean;
} & CommonStyledProps;

/** How long the typeahead buffer survives after the last keystroke. */
const TYPEAHEAD_TIMEOUT = 500;

/**
 * The list's own enabled items, in DOM order. An item belongs to this list when
 * its nearest `[role="menu"]` ancestor is this element, so a nested menu's items
 * stay with the nested menu; disabled items are skipped by every movement and
 * are never focusable.
 */
const getEnabledItems = (list: HTMLElement | null): HTMLElement[] =>
  list === null
    ? []
    : Array.from(
        list.querySelectorAll<HTMLElement>('[role="menuitem"]')
      ).filter(
        item =>
          item.closest('[role="menu"]') === list &&
          item.getAttribute('aria-disabled') !== 'true'
      );

/**
 * Case-insensitive prefix match over the items, wrapping, starting at `from`.
 * The needle arrives lower-cased; an item's text is its trimmed `textContent`.
 */
const findItem = (items: HTMLElement[], needle: string, from: number) => {
  for (let step = 0; step < items.length; step += 1) {
    const item = items[(from + step) % items.length];
    const text = (item.textContent ?? '').trim().toLowerCase();
    if (text.startsWith(needle)) return item;
  }
  return null;
};

/*
 * The reference is `styled.ul` with `role="menu"` in `.attrs()`; the keyboard
 * model below is the port's, since the reference has none (`// TODO keyboard
 * controls`). It owns only activation and focus: visibility and placement stay
 * with the consumer, and Escape is never intercepted.
 */
const MenuList = forwardRef<HTMLUListElement, MenuListProps>(
  (
    {
      children,
      className,
      fullWidth,
      inline,
      onFocus,
      onKeyDown,
      role = 'menu',
      // Accepted and unused, as in the reference: it declares `shadow` but
      // never reads it.
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      shadow,
      ...otherProps
    },
    ref
  ) => {
    const listRef = useRef<HTMLUListElement>(null);
    const handleListRef = useForkRef(ref, listRef);
    const [activeItem, setActiveItem] = useState<HTMLElement | null>(null);
    const typeaheadRef = useRef<{
      buffer: string;
      cycling: boolean;
      timeout?: number;
    }>({ buffer: '', cycling: false });

    /*
     * Roving tabindex: the list always has an active item while it has an
     * enabled one. Re-running after every render is what notices an item that
     * left the list, and the early return keeps the state write from looping.
     */
    useLayoutEffect(() => {
      const items = getEnabledItems(listRef.current);
      if (activeItem !== null && items.includes(activeItem)) return;
      setActiveItem(items[0] ?? null);
    }, [activeItem, children]);

    const moveTo = (item: HTMLElement) => {
      setActiveItem(item);
      item.focus();
    };

    useEffect(
      () => () => {
        window.clearTimeout(typeaheadRef.current.timeout);
      },
      []
    );

    const handleFocus = (event: React.FocusEvent<HTMLUListElement>) => {
      onFocus?.(event);
      if (event.defaultPrevented) return;

      const target = event.target as HTMLElement;
      if (getEnabledItems(listRef.current).includes(target)) {
        setActiveItem(target);
      }
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      /*
       * A descendant of an item keeps its own keys: an `<a>` or an input inside
       * a menu item activates or types on its own, and the list only handles a
       * key that arrives on the item itself.
       */
      const target = event.target as HTMLElement;
      const targetItem = target.closest<HTMLElement>('[role="menuitem"]');
      if (targetItem !== null && targetItem !== target) return;

      const { key } = event;
      const items = getEnabledItems(listRef.current);
      const current = targetItem ?? activeItem;
      const index = current === null ? -1 : items.indexOf(current);

      if (
        key === KEYBOARD_KEY_CODES.ARROW_DOWN ||
        key === KEYBOARD_KEY_CODES.ARROW_RIGHT
      ) {
        if (items.length === 0) return;
        event.preventDefault();
        moveTo(items[(index + 1) % items.length]);
        return;
      }

      if (
        key === KEYBOARD_KEY_CODES.ARROW_UP ||
        key === KEYBOARD_KEY_CODES.ARROW_LEFT
      ) {
        if (items.length === 0) return;
        event.preventDefault();
        moveTo(items[index <= 0 ? items.length - 1 : index - 1]);
        return;
      }

      if (key === KEYBOARD_KEY_CODES.HOME) {
        if (items.length === 0) return;
        event.preventDefault();
        moveTo(items[0]);
        return;
      }

      if (key === KEYBOARD_KEY_CODES.END) {
        if (items.length === 0) return;
        event.preventDefault();
        moveTo(items[items.length - 1]);
        return;
      }

      /*
       * Enter and space activate the item through its own `.click()`, so its
       * `onClick` runs exactly once. Disabled items have no `onClick` and are
       * not in `items`, so they never activate.
       */
      if (key === KEYBOARD_KEY_CODES.ENTER || key === ' ') {
        if (index < 0) return;
        event.preventDefault();
        items[index].click();
        return;
      }

      /* Escape belongs to the consumer: it closes the menu, the list does not. */

      /*
       * Typeahead. One character searches after the current item; repeating it
       * cycles the items that start with it, and a different character after
       * that starts a new one-character search. A buffer built without a
       * repetition continues from the current item as a prefix.
       */
      if (key.length !== 1 || key === ' ') return;

      const typeahead = typeaheadRef.current;
      window.clearTimeout(typeahead.timeout);
      typeahead.timeout = window.setTimeout(() => {
        typeahead.buffer = '';
        typeahead.cycling = false;
      }, TYPEAHEAD_TIMEOUT);

      let needle: string;
      let from: number;

      if (typeahead.buffer.length === 0) {
        /* A fresh buffer: one character, from the item after the current one. */
        typeahead.buffer = key;
        needle = key;
        from = index + 1;
      } else if (typeahead.cycling) {
        /*
         * Cycling: the same character again moves on to the next match, and any
         * other character starts a new one-character search from the item after
         * the current one. Appending would search "bbc", which matches nothing.
         */
        typeahead.buffer = key;
        needle = key;
        from = index + 1;
      } else if (
        key === typeahead.buffer[typeahead.buffer.length - 1] &&
        typeahead.buffer
          .split('')
          .every(character => character === typeahead.buffer[0])
      ) {
        /* The buffer is already one repeated character: this repeat cycles. */
        typeahead.cycling = true;
        typeahead.buffer += key;
        needle = key;
        from = index + 1;
      } else {
        typeahead.buffer += key;
        needle = typeahead.buffer;
        from = Math.max(index, 0);
      }

      const match = findItem(items, needle.toLowerCase(), from);

      if (match !== null) {
        moveTo(match);
      }
    };

    const contextValue = useMemo(
      () => ({ activeItem, setActiveItem }),
      [activeItem]
    );

    return (
      <MenuListContext.Provider value={contextValue}>
        <ul
          ref={handleListRef}
          role={role}
          className={cn(
            'box-border',
            fullWidth ? 'w-full' : 'w-auto',
            'p-1',
            createBorderStyles({ style: 'window' }),
            createBoxStyles(),
            inline && 'inline-flex items-center',
            'list-none relative',
            className
          )}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          {...otherProps}
        >
          {children}
        </ul>
      </MenuListContext.Provider>
    );
  }
);

MenuList.displayName = 'MenuList';

export * from './MenuListItem';

export { MenuList };
export type { MenuListProps };
