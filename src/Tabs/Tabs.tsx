import React, {
  forwardRef,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import useForkRef from '../common/hooks/useForkRef';
import { useId } from '../common/hooks/useId';
import { cn, KEYBOARD_KEY_CODES, noOp } from '../common/utils';
import { CommonStyledProps } from '../types';

import { TabProps } from './Tab';
import TabFrameContext from './TabFrameContext';
import TabsContext from './TabsContext';

type TabsProps = {
  value?: TabProps['value'];
  onChange?: TabProps['onClick'];
  children?: React.ReactNode;
  rows?: number;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value'> &
  CommonStyledProps;

/*
 * The reference's StyledRow. `flex-wrap: no-wrap` is not a CSS value and
 * computes `nowrap`, so the port writes the keyword. The rule that frames every
 * row after the first is a set of utilities on the row itself (`rowClasses`),
 * instead of the reference's `:not(:first-child):before`.
 */
const rowClasses = (isFirstRow: boolean) =>
  cn(
    'relative flex flex-nowrap text-left left-[8px] w-[calc(100%_-_8px)]',
    !isFirstRow &&
      cn(
        'before:absolute before:inset-x-0 before:h-full',
        'before:border-r-2 before:border-l-2',
        'before:border-border-darkest before:border-l-border-lightest'
      )
  );

const splitToChunks = <T,>(array: T[], parts: number) => {
  const result: T[][] = [];
  for (let i = parts; i > 0; i -= 1) {
    result.push(array.splice(0, Math.ceil(array.length / i)));
  }
  return result;
};

/**
 * The enabled tabs of one tablist, in DOM order. A tab belongs to this list when
 * its nearest `[role="tablist"]` ancestor is this element, so a nested Tabs'
 * tabs stay with the nested list; a disabled tab is skipped by every movement
 * and never takes focus.
 */
const getEnabledTabs = (root: HTMLElement | null): HTMLButtonElement[] =>
  root === null
    ? []
    : Array.from(
        root.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      ).filter(tab => tab.closest('[role="tablist"]') === root && !tab.disabled);

type TabEntry = {
  /** The consumer's element. */
  element: React.ReactElement<TabProps>;
  /** Its place in the original children order, null children skipped. */
  index: number;
  selected: boolean;
};

/*
 * The reference is `styled.div` with `role="tablist"`; the rows, the roving
 * tabindex and the keyboard model below are the port's, since the reference has
 * none (`// TODO keyboard controls`). Activation stays manual: the arrows, Home
 * and End only move focus, and Enter, space or a click select through the tab's
 * own `.click()`, so the injected `onClick` and `onChange` run exactly once.
 */
const Tabs = forwardRef<HTMLDivElement, TabsProps>(
  (
    {
      children,
      className,
      id,
      onChange = noOp,
      onKeyDown,
      rows = 1,
      value,
      ...otherProps
    },
    ref
  ) => {
    const baseId = useId(id);
    const inFrame = useContext(TabFrameContext) !== null;
    const rootRef = useRef<HTMLDivElement>(null);
    const handleRef = useForkRef(ref, rootRef);
    const restoreFocusRef = useRef<HTMLElement | null>(null);
    const [focusedTab, setFocusedTab] = useState<HTMLElement | null>(null);

    /*
     * The tabs in the original children order, null children skipped: a null
     * child returns null from the reference's `React.Children.map` callback,
     * which drops it, so it takes no slot and never affects the row sizes.
     */
    const entries = useMemo(() => {
      const list: TabEntry[] = [];
      let index = 0;

      React.Children.forEach(children, child => {
        if (!React.isValidElement<TabProps>(child)) return;

        list.push({
          element: child,
          index,
          selected: child.props.value === value
        });
        index += 1;
      });

      return list;
    }, [children, value]);

    /*
     * Roving tabindex: the list always has one focusable tab while it has an
     * enabled one. The selected tab is the first choice, otherwise the first
     * enabled tab; re-running after every render is what notices a tab that left
     * the list or was disabled, and the early return keeps it from looping.
     */
    useLayoutEffect(() => {
      const tabs = getEnabledTabs(rootRef.current);
      if (focusedTab !== null && tabs.includes(focusedTab as HTMLButtonElement)) {
        return;
      }
      const selected = tabs.find(
        tab => tab.getAttribute('aria-selected') === 'true'
      );
      setFocusedTab(selected ?? tabs[0] ?? null);
    });

    /*
     * Moving the selected row to the bottom moves the tab in the DOM, which
     * drops the browser's focus. The activated element is remembered on click
     * and put back after the commit that reorders the rows, which is the render
     * that changes `value`. It is only restored when focus was dropped to the
     * document, never stolen from another element.
     */
    useLayoutEffect(() => {
      const element = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (element === null || !element.isConnected) return;

      const active = document.activeElement;
      if (active === element || (active !== null && active !== document.body)) {
        return;
      }
      element.focus();
    }, [value]);

    /*
     * The selected tab's original index, or -1. Keying the roving effect on this
     * number rather than on `value` keeps it still when a consumer passes a
     * fresh object that means the same tab on every render.
     */
    const selectedIndex = useMemo(() => {
      const selected = entries.find(entry => entry.selected);
      return selected === undefined ? -1 : selected.index;
    }, [entries]);

    /*
     * The roving tab stop follows the selection, including one the consumer set
     * from the outside (a controlled `value`, a reset), so the newly selected
     * tab is the focusable one. The arrows move `focusedTab` without changing
     * the selection, and this effect does not run for them. It only moves the
     * roving state: browser focus is left where it is.
     */
    useLayoutEffect(() => {
      const tabs = getEnabledTabs(rootRef.current);
      const selected = tabs.find(
        tab => tab.getAttribute('aria-selected') === 'true'
      );
      if (selected === undefined) return;
      setFocusedTab(selected);
    }, [selectedIndex]);

    const rowsToRender = useMemo(() => {
      const nodes = entries.map(entry => {
        const tabId = `${baseId}-tab-${entry.index}`;
        return React.cloneElement(entry.element, {
          key: tabId,
          selected: entry.selected,
          id: entry.element.props.id ?? tabId,
          'aria-controls':
            entry.element.props['aria-controls'] ??
            `${baseId}-panel-${entry.index}`,
          onClick: (
            tabValue: unknown,
            event: React.MouseEvent<HTMLButtonElement>
          ) => {
            const element = event.currentTarget;
            setFocusedTab(element);
            /*
             * Only a tab that was not selected can reorder the rows, so only
             * that activation has a focus position to put back. Clicking the
             * selected tab leaves nothing pending for a later `value` change to
             * act on.
             */
            if (!entry.selected) restoreFocusRef.current = element;
            onChange(tabValue, event);
          }
        });
      });

      const tabRows = splitToChunks(nodes, rows).map((tabs, i) => ({
        key: i,
        tabs
      }));

      // Move the row containing the currently selected tab to the bottom.
      if (tabRows.length > 0) {
        const selectedRowIndex = tabRows.findIndex(tabRow =>
          tabRow.tabs.some(tab => tab.props.selected === true)
        );
        tabRows.push(tabRows.splice(selectedRowIndex, 1)[0]);
      }

      return tabRows;
    }, [baseId, entries, onChange, rows]);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      // The reference types Tabs' props after `<button>` although it renders a div.
      onKeyDown?.(event as unknown as React.KeyboardEvent<HTMLButtonElement>);
      if (event.defaultPrevented) return;
      /* A modifier combination is the consumer's or the browser's, not ours. */
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const current = target?.closest<HTMLElement>('[role="tab"]') ?? null;
      const root = rootRef.current;
      if (current === null || root === null) return;
      if (current.closest('[role="tablist"]') !== root) return;

      const tabs = getEnabledTabs(root);
      const index = tabs.indexOf(current as HTMLButtonElement);
      const { key } = event;

      const moveTo = (next: HTMLElement) => {
        event.preventDefault();
        setFocusedTab(next);
        next.focus();
      };

      if (key === KEYBOARD_KEY_CODES.ARROW_RIGHT) {
        if (tabs.length === 0) return;
        moveTo(tabs[(index + 1) % tabs.length]);
        return;
      }

      if (key === KEYBOARD_KEY_CODES.ARROW_LEFT) {
        if (tabs.length === 0) return;
        moveTo(tabs[index <= 0 ? tabs.length - 1 : index - 1]);
        return;
      }

      if (key === KEYBOARD_KEY_CODES.HOME) {
        if (tabs.length === 0) return;
        moveTo(tabs[0]);
        return;
      }

      if (key === KEYBOARD_KEY_CODES.END) {
        if (tabs.length === 0) return;
        moveTo(tabs[tabs.length - 1]);
        return;
      }

      /*
       * Enter and space activate the tab through its own `.click()`, so the
       * click handler the list injected runs exactly once. `preventDefault` is
       * what keeps the browser from firing the button's own synthetic click on
       * top of it. Escape is not handled here: it belongs to the consumer.
       */
      if (key === KEYBOARD_KEY_CODES.ENTER || key === ' ') {
        event.preventDefault();
        current.click();
      }
    };

    const contextValue = useMemo(
      () => ({ focusedTab, isMultiRow: rows > 1, setFocusedTab }),
      [focusedTab, rows]
    );

    return (
      <TabsContext.Provider value={contextValue}>
        <div
          className={cn(
            'relative box-content',
            inFrame && 'shrink-0',
            className
          )}
          id={id}
          onKeyDown={handleKeyDown}
          ref={handleRef}
          {...(otherProps as React.HTMLAttributes<HTMLDivElement>)}
          role='tablist'
        >
          {rowsToRender.map((row, rowIndex) => (
            <div
              className={rowClasses(rowIndex === 0)}
              data-testid='tab-row'
              key={row.key}
            >
              {row.tabs}
            </div>
          ))}
        </div>
      </TabsContext.Provider>
    );
  }
);

Tabs.displayName = 'Tabs';

export { Tabs, TabsProps };
