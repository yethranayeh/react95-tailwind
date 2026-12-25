import React, { forwardRef } from 'react';
import { createDisabledTextStyles } from '../common';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type GroupBoxProps = {
  label?: React.ReactNode;
  children?: React.ReactNode;
  disabled?: boolean;
  variant?: 'default' | 'flat';
} & React.FieldsetHTMLAttributes<HTMLFieldSetElement> &
  CommonStyledProps;

/*
 * The reference's `StyledFieldset`: a 2px solid border, `borderLightest` by default
 * and `flatDark` when flat, and the two 1px `borderDark` rings that only the default
 * variant paints. The rings are a `box-shadow` with no Tailwind shadow utility in
 * front of it, so they are one arbitrary property over the `--t-border-dark` token.
 *
 * `box-content` restores the reference's box: no reset gives its fieldset a
 * `box-sizing`, so it computes `content-box` and its `width`/`height` are the content
 * box, while preflight's universal `border-box` reports the painted one. The painted
 * rect is the same either way; the computed `width`/`height` are not.
 */
const fieldsetClasses = ({
  disabled,
  variant
}: {
  disabled: boolean;
  variant: 'default' | 'flat';
}) =>
  cn(
    'relative box-content border-w95 p-[16px] mt-[8px] text-[1rem] text-material-text',
    variant === 'flat'
      ? 'border-flat-dark'
      : 'border-border-lightest [box-shadow:-1px_-1px_0_1px_var(--t-border-dark),inset_-1px_-1px_0_1px_var(--t-border-dark)]',
    disabled && createDisabledTextStyles()
  );

const legendClasses = ({ variant }: { variant: 'default' | 'flat' }) =>
  cn(
    'flex absolute top-0 left-[8px] px-[8px] text-[1rem] select-none',
    '[transform:translateY(calc(-50%_-_2px))]',
    variant === 'flat' ? 'bg-canvas' : 'bg-material'
  );

const GroupBox = forwardRef<HTMLFieldSetElement, GroupBoxProps>(
  (
    {
      label,
      disabled = false,
      variant = 'default',
      children,
      as: Component = 'fieldset',
      className,
      ...otherProps
    },
    ref
  ) => {
    return (
      <Component
        aria-disabled={disabled}
        ref={ref}
        className={cn(fieldsetClasses({ disabled, variant }), className)}
        {...otherProps}
      >
        {label && <legend className={legendClasses({ variant })}>{label}</legend>}
        {children}
      </Component>
    );
  }
);

GroupBox.displayName = 'GroupBox';

export { GroupBox };
export type { GroupBoxProps };
