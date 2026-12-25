import type { BorderStyles, Theme } from '../types';
import {
  backgroundClassMap,
  borderStyleMap,
  foregroundClassMap,
  invertedBorderStyleMap
} from './styleEngine';
import { cn } from './utils';

export const shadow = '4px 4px 10px 0 rgba(0, 0, 0, 0.35)';
export const insetShadow = 'inset 2px 2px 3px rgba(0,0,0,0.2)';

export const createDisabledTextStyles = () => 'text-disabled';

export const createBoxStyles = ({
  background = 'material',
  color = 'materialText'
}: { background?: keyof Theme; color?: keyof Theme } = {}) =>
  cn(
    'box-border inline-block',
    backgroundClassMap[background],
    foregroundClassMap[color]
  );

/**
 * The hatch texture is the `.bg-hatched` class now; its colours and pixel size
 * are the `--w95-hatch-*` variables. The old parameters stay until the
 * remaining call sites are migrated (R95-16, R95-18, R95-23).
 */
export const createHatchedBackground = (
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _args: {
    mainColor?: string;
    secondaryColor?: string;
    pixelSize?: number;
  } = {}
) => 'bg-hatched';

export const createFlatBoxStyles = () =>
  'relative box-border inline-block bg-canvas text-material-text border-2 border-canvas outline-2 outline-flat-dark outline-offset-[-4px]';

export const createBorderStyles = ({
  invert = false,
  style = 'button'
}: { invert?: boolean; style?: BorderStyles } = {}) =>
  cn('border-w95', invert ? invertedBorderStyleMap[style] : borderStyleMap[style]);

export const focusOutline = () => 'focus-outline';

/**
 * Win95 scrollbar skin. Put it on the element that scrolls (`overflow-auto`);
 * it only styles that element's own scrollbars, and adds no overflow itself.
 * Any `variant` other than `'flat'` is the default, matching `react95@4.0.0`.
 */
export const createScrollbars = (variant: string = 'default') =>
  cn('custom-scrollbar', variant === 'flat' && 'custom-scrollbar-flat');

/**
 * Restores text selection inside a container that carries `select-none`.
 * Fields must stay selectable and typable, including in Safari: Tailwind v4's
 * `select-text` emits both `-webkit-user-select: text` and `user-select: text`
 * (verified with Tailwind's own compiler).
 */
export const selectableFieldClasses =
  '[&_input]:select-text [&_textarea]:select-text [&_[contenteditable]]:select-text';

/**
 * The shared inset surface: the `StyledScrollView` frame without its scroll
 * region, for Monitor, TextInput, Table and ScrollView wrappers. It adds no
 * `overflow`, so scrolling stays with the element that needs it.
 */
export const createInsetSurface = ({
  shadow = true
}: { shadow?: boolean } = {}) =>
  cn('inset-surface', shadow && 'inset-surface-shadow');
