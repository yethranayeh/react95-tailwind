import React, { forwardRef } from 'react';

import { createFlatBoxStyles, createInsetSurface } from '../common';
import { LabelText, StyledInput, StyledLabel } from '../common/SwitchBase';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type RadioVariant = 'default' | 'flat';

type RadioProps = {
  checked?: boolean;
  className?: string;
  disabled?: boolean;
  label?: string | number;
  name?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  style?: React.CSSProperties;
  value?: string | number | boolean;
  variant?: RadioVariant;
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'checked' | 'className' | 'disabled' | 'name' | 'onChange' | 'style' | 'value'
> &
  CommonStyledProps;

/* The reference's `sharedCheckboxStyles`, minus its `border-radius`. */
const sharedBoxClasses = 'w-5 h-5 flex items-center justify-around mr-2';

/*
 * The reference is `styled(StyledScrollView)` with `box-shadow: none`, which is
 * the shared inset surface without its shadow. Its `::before` keeps the frame's
 * 2px bevels and only adds the circular radius; `inset-surface::before` already
 * computes `content-box`, so `calc(100% - 4px)` matches the reference's paint.
 */
const defaultBoxClasses = (disabled: boolean) =>
  cn(
    createInsetSurface({ shadow: false }),
    sharedBoxClasses,
    '[border-radius:50%]',
    'before:rounded-[50%]',
    disabled ? 'bg-material' : 'bg-canvas'
  );

/*
 * `createFlatBoxStyles()` paints a 2px `flatDark` outline; the reference cancels
 * it (`outline: none`) and draws the ring on `::before` instead, as a 2px circle
 * over the same `calc(100% - 4px)` box. The pseudo-element is `content-box` in
 * the reference, hence `before:box-content`.
 */
const flatBoxClasses = (disabled: boolean) =>
  cn(
    createFlatBoxStyles(),
    sharedBoxClasses,
    'outline-none',
    '[border-radius:50%]',
    'before:absolute before:left-0 before:top-0 before:box-content',
    'before:h-[calc(100%-4px)] before:w-[calc(100%-4px)]',
    'before:border-2 before:border-solid before:border-flat-dark',
    'before:rounded-[50%]',
    disabled && 'bg-flat-light'
  );

const boxClasses: Record<RadioVariant, (disabled: boolean) => string> = {
  default: defaultBoxClasses,
  flat: flatBoxClasses
};

/* The reference's `Icon`: the 6x6 dot, absolutely centred in the box. */
const iconClasses = (disabled: boolean) =>
  cn(
    'absolute top-1/2 left-1/2 inline-block w-[6px] h-[6px]',
    '[border-radius:50%] [transform:translate(-50%,-50%)]',
    disabled ? 'bg-checkmark-disabled' : 'bg-checkmark'
  );

const Radio = forwardRef<HTMLInputElement, RadioProps>(
  (
    {
      checked,
      className = '',
      disabled = false,
      label = '',
      onChange,
      style = {},
      value,
      variant = 'default',
      ...otherProps
    },
    ref
  ) => (
    <StyledLabel $disabled={disabled} className={className} style={style}>
      <div role='presentation' className={boxClasses[variant](disabled)}>
        {checked && (
          <span data-testid='checkmarkIcon' className={iconClasses(disabled)} />
        )}
      </div>
      <StyledInput
        disabled={disabled}
        onChange={disabled ? undefined : onChange}
        readOnly={disabled}
        type='radio'
        checked={checked}
        // The reference's own prop type allows a boolean here; the DOM does not.
        value={value as string | number | undefined}
        ref={ref}
        {...otherProps}
      />
      {label && <LabelText>{label}</LabelText>}
    </StyledLabel>
  )
);

Radio.displayName = 'Radio';

export { Radio };
export type { RadioProps };
