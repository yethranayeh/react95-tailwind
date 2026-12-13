import type { BorderStyles, Theme } from '../types';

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

/** Background utility for each theme colour; `name` is not a colour. */
export const backgroundClassMap: Record<keyof Theme, string> = {
  name: '',
  anchor: 'bg-anchor',
  anchorVisited: 'bg-anchor-visited',
  borderDark: 'bg-border-dark',
  borderDarkest: 'bg-border-darkest',
  borderLight: 'bg-border-light',
  borderLightest: 'bg-border-lightest',
  canvas: 'bg-canvas',
  canvasText: 'bg-canvas-text',
  canvasTextDisabled: 'bg-canvas-text-disabled',
  canvasTextDisabledShadow: 'bg-canvas-text-disabled-shadow',
  canvasTextInvert: 'bg-canvas-text-invert',
  checkmark: 'bg-checkmark',
  checkmarkDisabled: 'bg-checkmark-disabled',
  desktopBackground: 'bg-desktop-background',
  flatDark: 'bg-flat-dark',
  flatLight: 'bg-flat-light',
  focusSecondary: 'bg-focus-secondary',
  headerBackground: 'bg-header-background',
  headerNotActiveBackground: 'bg-header-not-active-background',
  headerNotActiveText: 'bg-header-not-active-text',
  headerText: 'bg-header-text',
  hoverBackground: 'bg-hover-background',
  material: 'bg-material',
  materialDark: 'bg-material-dark',
  materialText: 'bg-material-text',
  materialTextDisabled: 'bg-material-text-disabled',
  materialTextDisabledShadow: 'bg-material-text-disabled-shadow',
  materialTextInvert: 'bg-material-text-invert',
  progress: 'bg-progress',
  tooltip: 'bg-tooltip'
};

/** Foreground utility for each theme colour; `name` is not a colour. */
export const foregroundClassMap: Record<keyof Theme, string> = {
  name: '',
  anchor: 'text-anchor',
  anchorVisited: 'text-anchor-visited',
  borderDark: 'text-border-dark',
  borderDarkest: 'text-border-darkest',
  borderLight: 'text-border-light',
  borderLightest: 'text-border-lightest',
  canvas: 'text-canvas',
  canvasText: 'text-canvas-text',
  canvasTextDisabled: 'text-canvas-text-disabled',
  canvasTextDisabledShadow: 'text-canvas-text-disabled-shadow',
  canvasTextInvert: 'text-canvas-text-invert',
  checkmark: 'text-checkmark',
  checkmarkDisabled: 'text-checkmark-disabled',
  desktopBackground: 'text-desktop-background',
  flatDark: 'text-flat-dark',
  flatLight: 'text-flat-light',
  focusSecondary: 'text-focus-secondary',
  headerBackground: 'text-header-background',
  headerNotActiveBackground: 'text-header-not-active-background',
  headerNotActiveText: 'text-header-not-active-text',
  headerText: 'text-header-text',
  hoverBackground: 'text-hover-background',
  material: 'text-material',
  materialDark: 'text-material-dark',
  materialText: 'text-material-text',
  materialTextDisabled: 'text-material-text-disabled',
  materialTextDisabledShadow: 'text-material-text-disabled-shadow',
  materialTextInvert: 'text-material-text-invert',
  progress: 'text-progress',
  tooltip: 'text-tooltip'
};
