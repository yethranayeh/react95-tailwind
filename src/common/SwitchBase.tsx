import React, { forwardRef } from 'react';
import { createDisabledTextStyles } from './index';
import { cn } from './utils';

/** The reference's control box size, shared by Radio, Checkbox and TreeView. */
export const size = 20;

/*
 * The reference's `StyledInput`: the real control, invisible, laid over the
 * label. `switch-input` is the hook for the sibling focus ring in
 * components.css (the reference nests that rule inside `LabelText`).
 *
 * `font: revert` and `color: revert` undo preflight's `font: inherit` and
 * `color: inherit` on form controls. The reference's input declares neither, so
 * it keeps the UA control font (13.3333px Arial, `line-height: normal`) and the
 * UA control colour (black, and the platform's grey when disabled); the control
 * is invisible, so this only keeps the element's computed style what the
 * reference's is, rather than inheriting the label's.
 */
const inputClasses = cn(
  'absolute left-0 m-0 w-5 h-5 opacity-0 z-[-1] [font:revert] [color:revert]',
  'switch-input'
);

const StyledInput = forwardRef<
  HTMLInputElement,
  React.ComponentPropsWithoutRef<'input'>
>(({ className, ...otherProps }, ref) => (
  <input ref={ref} className={cn(inputClasses, className)} {...otherProps} />
));

StyledInput.displayName = 'StyledInput';

type StyledLabelProps = React.ComponentPropsWithoutRef<'label'> & {
  /** The reference's transient prop: consumed here, never rendered. */
  $disabled?: boolean;
};

/*
 * The reference also resets the label inside a `StyledMenuListItem` (`margin: 0;
 * height: 100%`, and the inverted colour on hover). That is the unlayered rule in
 * components.css, scoped by `.menu-list-item`, because it has to beat the
 * utilities below. `switch-label` and `switch-label-disabled` are its hooks and
 * paint nothing themselves.
 */
export const switchLabelClasses = ($disabled: boolean) =>
  cn(
    'inline-flex items-center relative my-[8px] select-none text-[1rem]',
    $disabled
      ? cn('cursor-auto', createDisabledTextStyles())
      : 'cursor-pointer text-material-text',
    'switch-label',
    $disabled && 'switch-label-disabled'
  );

const StyledLabel = forwardRef<HTMLLabelElement, StyledLabelProps>(
  ({ $disabled = false, className, ...otherProps }, ref) => (
    <label
      ref={ref}
      className={cn(switchLabelClasses($disabled), className)}
      {...otherProps}
    />
  )
);

StyledLabel.displayName = 'StyledLabel';

/* `switch-label-text` carries the sibling focus ring, as above. */
const LabelText = forwardRef<
  HTMLSpanElement,
  React.ComponentPropsWithoutRef<'span'>
>(({ className, ...otherProps }, ref) => (
  <span
    ref={ref}
    className={cn('inline-block leading-none p-[2px] switch-label-text', className)}
    {...otherProps}
  />
));

LabelText.displayName = 'LabelText';

export { LabelText, StyledInput, StyledLabel };
