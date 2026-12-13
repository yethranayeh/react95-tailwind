import type { BorderStyles } from '../types';

export function getSize(value: number | string | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

export type { BorderStyles };

/** Bevel class for each style, matching `createBorderStyles` at react95@4. */
export const borderStyleMap: Record<BorderStyles, string> = {
  button: 'border-raised',
  buttonPressed: 'border-sunken',
  buttonThin: 'border-thin-raised',
  buttonThinPressed: 'border-thin-sunken',
  field: 'border-field',
  grouping: 'border-grouping',
  status: 'border-status',
  window: 'border-window'
};

/** The same bevel with the light and dark sides swapped. */
export const invertedBorderStyleMap: Record<BorderStyles, string> = {
  button: 'border-sunken',
  buttonPressed: 'border-raised',
  buttonThin: 'border-thin-sunken',
  buttonThinPressed: 'border-thin-raised',
  field: 'border-field-invert',
  grouping: 'border-grouping-invert',
  status: 'border-status-invert',
  window: 'border-window-invert'
};
