import React, { forwardRef, useLayoutEffect, useRef } from 'react';

import { selectableFieldClasses } from '../common';
import useForkRef from '../common/hooks/useForkRef';
import { cn, KEYBOARD_KEY_CODES } from '../common/utils';

type ToolbarProps = {
  children?: React.ReactNode;
  noPadding?: boolean;
} & React.HTMLAttributes<HTMLDivElement>;

const CANDIDATE_SELECTOR = 'button, a[href], [role="button"]';

/*
 * Fields and composite widgets handle their own keys, so the toolbar must not
 * intercept a key pressed inside one of them.
 */
const GROUPING_SELECTOR = [
  'input',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="slider"]',
  '[role="spinbutton"]',
  '[role="listbox"]',
  '[role="grid"]',
  '[role="tablist"]',
  '[role="menu"]',
  '[role="menubar"]',
  '[role="radiogroup"]',
  '[role="tree"]'
].join(', ');

/**
 * The toolbar's own items, in DOM order. An item belongs to this toolbar when
 * its nearest `[role="toolbar"]` ancestor is this element, so a nested
 * toolbar's items stay with it. Disabled items, popup triggers and anything
 * inside a field or composite widget are skipped.
 */
const getCandidates = (root: HTMLElement | null): HTMLElement[] =>
  root === null
    ? []
    : Array.from(root.querySelectorAll<HTMLElement>(CANDIDATE_SELECTOR)).filter(
        item =>
          item.closest('[role="toolbar"]') === root &&
          !item.matches(':disabled') &&
          item.getAttribute('aria-disabled') !== 'true' &&
          item.closest('[aria-haspopup]') === null &&
          item.closest(GROUPING_SELECTOR) === null
      );

const setRovingTabStop = (
  candidates: HTMLElement[],
  active: HTMLElement | null
) => {
  candidates.forEach(candidate => {
    // eslint-disable-next-line no-param-reassign
    candidate.tabIndex = candidate === active ? 0 : -1;
  });
};

const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(
  (
    {
      children,
      className,
      noPadding = false,
      onFocus,
      onKeyDown,
      role: roleProp,
      ...otherProps
    },
    ref
  ) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const handleRef = useForkRef(ref, rootRef);
    const activeItemRef = useRef<HTMLElement | null>(null);

    const hasName = Boolean(
      otherProps['aria-label'] || otherProps['aria-labelledby']
    );
    const role = roleProp ?? (hasName ? 'toolbar' : undefined);
    const isToolbar = role === 'toolbar';

    /*
     * Roving tab stop: after every render the active item is kept if it is
     * still a candidate, otherwise the first candidate takes the tab stop.
     * The children are arbitrary consumer nodes, so tabindex is written
     * directly on the DOM nodes.
     */
    useLayoutEffect(() => {
      if (!isToolbar) return;
      const root = rootRef.current;
      if (root === null) return;

      const candidates = getCandidates(root);
      const current = activeItemRef.current;
      const active =
        current !== null && candidates.includes(current)
          ? current
          : candidates[0] ?? null;
      activeItemRef.current = active;
      setRovingTabStop(candidates, active);
    });

    const promote = (item: HTMLElement | null) => {
      const root = rootRef.current;
      if (item === null || root === null) return;

      const candidates = getCandidates(root);
      if (!candidates.includes(item)) return;
      activeItemRef.current = item;
      setRovingTabStop(candidates, item);
    };

    const handleFocus = (event: React.FocusEvent<HTMLDivElement>) => {
      onFocus?.(event);
      if (event.defaultPrevented) return;
      if (!isToolbar) return;

      const target = event.target as Element | null;
      const item =
        target !== null && typeof target.closest === 'function'
          ? target.closest<HTMLElement>(CANDIDATE_SELECTOR)
          : null;
      promote(item);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (!isToolbar) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }

      const root = rootRef.current;
      if (root === null) return;

      const target = event.target as Element | null;
      if (
        target === null ||
        typeof target.closest !== 'function' ||
        target.closest(GROUPING_SELECTOR) !== null
      ) {
        return;
      }

      const current = target.closest<HTMLElement>(CANDIDATE_SELECTOR);
      if (current === null) return;

      const candidates = getCandidates(root);
      const index = candidates.indexOf(current);
      if (index === -1) return;

      const { key } = event;
      const moveTo = (next: HTMLElement) => {
        event.preventDefault();
        activeItemRef.current = next;
        setRovingTabStop(candidates, next);
        next.focus();
      };

      if (key === KEYBOARD_KEY_CODES.ARROW_RIGHT) {
        moveTo(candidates[(index + 1) % candidates.length]);
        return;
      }

      if (key === KEYBOARD_KEY_CODES.ARROW_LEFT) {
        moveTo(candidates[index <= 0 ? candidates.length - 1 : index - 1]);
        return;
      }

      if (key === KEYBOARD_KEY_CODES.HOME) {
        moveTo(candidates[0]);
        return;
      }

      if (key === KEYBOARD_KEY_CODES.END) {
        moveTo(candidates[candidates.length - 1]);
      }
    };

    return (
      <div
        ref={handleRef}
        className={cn(
          'relative flex items-center box-content select-none',
          selectableFieldClasses,
          noPadding ? 'p-0' : 'p-[4px]',
          className
        )}
        role={role}
        aria-orientation={isToolbar ? 'horizontal' : undefined}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
        {...otherProps}
      >
        {children}
      </div>
    );
  }
);

Toolbar.displayName = 'Toolbar';

export { Toolbar, ToolbarProps };
