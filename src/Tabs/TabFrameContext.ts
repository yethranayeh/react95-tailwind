import { createContext } from 'react';

/**
 * Internal to the Tabs family and not exported from the package. A `TabFrame`
 * provides it so `Tabs` and `TabBody` can see they sit inside a frame: `Tabs`
 * stops shrinking, and `TabBody` switches to its frame + inner scroll div
 * render. Null outside a frame, which keeps standalone `Tabs` and `TabBody`
 * output exactly as before.
 */
export type TabFrameContextValue = {
  scrollbars: 'native' | 'drawn';
};

/** Null outside a TabFrame. */
const TabFrameContext = createContext<TabFrameContextValue | null>(null);

export default TabFrameContext;
