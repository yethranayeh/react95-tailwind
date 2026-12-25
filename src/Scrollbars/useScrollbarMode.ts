import { useEffect, useState } from 'react';

export type ScrollbarMode = 'pending' | 'native' | 'css' | 'drawn';

/*
 * Decide how a scrollable target gets its Win95 scrollbars.
 *
 * `pending` is the server and first-client-render state so SSR markup matches
 * the legacy markup and hydration never mismatches. Once mounted, an effect
 * picks:
 * - `native` for touch-only pointers (coarse pointer): the OS scrollbar is
 *   preferable to a mouse-drag overlay, and the custom-scrollbar classes are
 *   removed so the browser paints its own untouched bars.
 * - `drawn` for Gecko (`-moz-appearance` is Firefox-only): Firefox has no
 *   ::-webkit-scrollbar, so we draw the bars ourselves. Do not use
 *   `selector(::-webkit-scrollbar)` here: current Firefox answers true to it
 *   while still not supporting the pseudo-element.
 * - `css` for WebKit/Blink, where the existing CSS rules style the native bar.
 */
export function useScrollbarMode(enabled: boolean): ScrollbarMode {
  const [mode, setMode] = useState<ScrollbarMode>('pending');

  useEffect(() => {
    if (!enabled) {
      setMode('native');
      return;
    }
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      setMode('native');
      return;
    }
    if (!window.matchMedia('(pointer: fine)').matches) {
      setMode('native');
      return;
    }
    if (
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('-moz-appearance', 'none')
    ) {
      setMode('drawn');
      return;
    }
    setMode('css');
  }, [enabled]);

  return mode;
}
