import {
  createDisabledTextStyles,
  createFlatBoxStyles,
  createInsetSurface,
  createScrollbars
} from '../common';
import { cn } from '../common/utils';

import { SelectVariants } from './Select.types';

/*
 * The reference's `Select.styles` declarations, as class strings. Everything
 * the reference expresses as a property is a utility here; no rule needed a
 * place in `components.css`. The two parent-state declarations -- the content's
 * paint while the trigger has focus, and the icon's 2px drop while the button is
 * active -- name their parent as a Tailwind group instead. `blockSizes.md` is
 * 36px, and a menu item is that height minus its 4px of item padding.
 */

const sharedWrapperClasses = 'inline-block h-[36px] text-[1rem]';

export const defaultSelectWrapperClasses = ({
  disabled,
  shadow
}: {
  disabled?: boolean;
  shadow?: boolean;
}) =>
  cn(
    // The helper defaults `shadow` to true, but the reference's Wrapper is
    // `styled(StyledScrollView)`, which reads the prop the component passed it:
    // Select passes `shadow`, SelectNative never does, so it paints no inset
    // shadow.
    createInsetSurface({ shadow: Boolean(shadow) }),
    sharedWrapperClasses,
    disabled ? createDisabledTextStyles() : 'text-canvas-text',
    disabled ? 'cursor-default' : 'cursor-pointer',
    disabled ? 'bg-material' : 'bg-canvas',
    'focus:outline-none'
  );

export const flatSelectWrapperClasses = ({
  disabled
}: {
  disabled?: boolean;
}) =>
  cn(
    createFlatBoxStyles(),
    sharedWrapperClasses,
    disabled ? createDisabledTextStyles() : 'text-canvas-text',
    disabled ? 'cursor-default' : 'cursor-pointer',
    // The helper carries no disabled switch, so the reference's flatLight comes
    // from the class, as it does on Button and TextInput.
    disabled && 'bg-flat-light'
  );

// The reference's `StyledInner` sets no `box-sizing` of its own, so on a div with no
// border and no padding it computes `content-box` -- the UA value -- while the fork's
// preflight makes every element `border-box`. `box-content` restores the reference's
// value; it cannot paint, because the trigger has neither a border nor padding.
export const innerClasses =
  'group/inner box-content flex h-full w-full items-center justify-between focus:outline-none';

export const selectContentClasses = cn(
  'box-border flex h-[calc(100%_-_4px)] w-[calc(100%_-_4px)] items-center',
  'mx-[2px] border-2 border-transparent pl-[4px] pr-[8px]',
  'overflow-hidden whitespace-nowrap select-none leading-[100%]',
  // `${StyledInner}:focus &` in the reference; `:focus-visible` is the fork's
  // convention for that state (R95-10).
  'group-focus-visible/inner:bg-hover-background',
  'group-focus-visible/inner:text-canvas-text-invert',
  'group-focus-visible/inner:border-dotted',
  'group-focus-visible/inner:border-focus-secondary'
);

export const dropdownButtonClasses = ({
  disabled,
  native,
  variant
}: {
  disabled?: boolean;
  native: boolean;
  variant?: SelectVariants;
}) =>
  cn(
    'group/dropdown w-[30px] p-0 shrink-0 h-full min-h-0',
    variant === 'flat' && 'mr-0',
    // The reference's flat box reads its `$disabled`: a disabled flat decoration is
    // flatLight, not canvas. Select's Button gets no `disabled` prop (the reference
    // passes only `$disabled`), so the state comes from the class here.
    variant === 'flat' && disabled && 'bg-flat-light',
    native &&
      (variant === 'flat'
        ? 'absolute right-0 h-full'
        : 'absolute top-[2px] right-[2px] h-[calc(100%_-_4px)]'),
    disabled || native ? 'pointer-events-none' : 'pointer-events-auto'
  );

export const dropdownIconClasses = ({ disabled }: { disabled?: boolean }) =>
  cn(
    'absolute left-1/2 top-1/2 inline-block h-0 w-0 -translate-x-1/2 -translate-y-1/2',
    'border-x-[6px] border-x-transparent border-t-[6px] border-t-material-text',
    // `${StyledDropdownButton}:active &` in the reference.
    'group-active/dropdown:mt-[2px]',
    disabled &&
      cn(
        'border-t-material-text-disabled',
        '[filter:drop-shadow(1px_1px_0_var(--t-material-text-disabled-shadow))]'
      )
  );

export const dropdownMenuClasses = ({
  variant
}: {
  variant?: SelectVariants;
}) =>
  cn(
    'box-border bg-canvas p-[2px] text-[1rem] cursor-pointer z-[1]',
    // The engine writes `--available-height`; the reference has no cap, so the
    // menu only scrolls once it could not fit in the viewport.
    'max-h-[var(--available-height)] overflow-y-auto',
    // The reference's `shadow`, without the empty layers a `shadow-*` utility
    // composes (the same reason as `.frame-shadow`).
    '[box-shadow:var(--shadow-tooltip)]',
    variant === 'flat'
      ? 'w-[var(--anchor-width)] border-x-2 border-b-2 border-flat-dark'
      : 'w-[calc(var(--anchor-width)_-_2px)] border-x-2 border-b-2 border-border-darkest',
    createScrollbars(variant)
  );

export const dropdownMenuItemClasses = ({ active }: { active: boolean }) =>
  cn(
    'box-border w-full pl-[8px] h-[calc(36px_-_4px)]',
    // `text-[1rem]` must come before the line-height: tailwind-merge treats a
    // font-size utility as conflicting with `leading-*` and drops it.
    'text-[1rem] leading-[calc(36px_-_4px)]',
    'text-canvas-text whitespace-nowrap overflow-hidden text-ellipsis',
    'select-none focus:outline-none',
    active && 'bg-hover-background text-canvas-text-invert'
  );

export const nativeSelectClasses = ({ disabled }: { disabled?: boolean }) =>
  cn(
    'block box-border w-full h-full m-0 border-0 rounded-none bg-transparent',
    'pl-[4px] pr-[30px] whitespace-nowrap overflow-hidden',
    // Font size first, for the same tailwind-merge reason as the menu item.
    'text-[1rem] leading-[100%] text-inherit',
    // The reference's reset leaves `select` out of its `font: inherit` list, so
    // react95@4.0.0's native select paints in the browser's own control font. The
    // fork's preflight inherits the 95 stack instead; `revert` rolls the family back
    // to the UA's value, which is what the reference shows (and what sets its width).
    '[font-family:revert]',
    // Preflight normalises a disabled control's `opacity` to 1; the reference sets
    // nothing and shows the UA's disabled fade. `revert` rolls the author origin back
    // to the UA value rather than pinning Chromium's measured 0.7, the same way
    // TextInput's placeholder colour is restored.
    disabled && '[opacity:revert]',
    'select-none appearance-none cursor-pointer',
    '[-webkit-tap-highlight-color:transparent]',
    disabled && cn(createDisabledTextStyles(), 'bg-material cursor-default')
  );
