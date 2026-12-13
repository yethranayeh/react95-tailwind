import { position as sdkPosition } from '@ui-sdk/core';

/*
 * The one interaction dependency (`@ui-sdk/core`, pinned exact). This module is
 * the whole surface of it: the SDK's types stop here, so nothing under
 * `src` exposes an `@ui-sdk/*` type, and replacing the engine later is this
 * file. The pinned beta is re-checked on every upgrade (R95-7).
 */

/** Stops whatever the engine started watching. */
export type PositionCleanup = () => void;

export type PositionSide = 'top' | 'right' | 'bottom' | 'left';

export type PositionAlign = 'start' | 'center' | 'end';

export type PositionOptions = {
  /** Side of the anchor to open on; flips when there is no room. */
  side?: PositionSide;
  /** How the element lines up along that side. */
  align?: PositionAlign;
  /** Gap between the anchor and the element, in pixels. */
  sideOffset?: number;
  /** Shift along the anchor, in pixels. */
  alignOffset?: number;
  /** Space kept from the viewport edges, in pixels. */
  collisionPadding?: number;
};

/**
 * Places `element` beside `anchor` and keeps it there while either moves,
 * writing `data-side`, `data-align`, `--available-width`, `--available-height`
 * and `--anchor-width` inline. The element stays in the DOM where it is; the
 * engine only positions it, so the caller owns the popover layer and dismissal.
 */
export const position = (
  anchor: HTMLElement,
  element: HTMLElement,
  options: PositionOptions = {}
): PositionCleanup => {
  const stop = sdkPosition(anchor, element, options);

  return () => {
    stop();
  };
};

/*
 * The popover methods are missing in jsdom, and the specs render these
 * components there, so both helpers no-op instead of throwing. A jsdom element
 * is never in a popover state, which the probe below reports.
 */
const isPopoverOpen = (element: HTMLElement) => {
  try {
    return element.matches(':popover-open');
  } catch {
    return false;
  }
};

/** Shows `element` when the popover API is available and it is not showing. */
export const showPopover = (element: HTMLElement | null) => {
  if (!element || typeof element.showPopover !== 'function') {
    return;
  }

  if (isPopoverOpen(element)) {
    return;
  }

  element.showPopover();
};

/** Hides `element` when the popover API is available and it is showing. */
export const hidePopover = (element: HTMLElement | null) => {
  if (!element || typeof element.hidePopover !== 'function') {
    return;
  }

  if (!isPopoverOpen(element)) {
    return;
  }

  element.hidePopover();
};
