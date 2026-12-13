import { createContext } from 'react';

/**
 * The reference has no keyboard model of its own, so the shared state below is
 * the port's. `Tabs` owns which tab is the roving one; a tab inside a `Tabs`
 * reads that to render its `tabIndex` and reports focus back, so a mouse click
 * moves the roving tabindex onto the tab the browser focused.
 */
export type TabsContextValue = {
  /**
   * True when `Tabs` renders more than one row (`rows > 1`). The reference
   * styles the tabs from a parent selector; the port hands the flag to the tabs
   * instead, so the rules stay utilities on the elements.
   */
  isMultiRow: boolean;
  /** The tab that carries `tabIndex` 0, or null before the first layout effect. */
  focusedTab: HTMLElement | null;
  setFocusedTab: (tab: HTMLElement | null) => void;
};

/** Null outside a Tabs, which is how a standalone tab knows it has no list. */
const TabsContext = createContext<TabsContextValue | null>(null);

export default TabsContext;
