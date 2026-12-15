import React, { forwardRef } from 'react';
import { Button } from '../Button/Button';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import { cn, noOp } from '../common/utils';
import { Separator } from '../Separator/Separator';
import { CommonStyledProps } from '../types';

type ColorInputProps = {
  defaultValue?: string;
  disabled?: boolean;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  value?: string;
  variant?: 'default' | 'flat';
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'defaultValue' | 'disabled' | 'onChange' | 'value'
> &
  CommonStyledProps;

const colorInputClasses = cn(
  'box-border w-full h-full absolute left-0 top-0 opacity-0 z-[1] cursor-pointer disabled:cursor-default',
  // Identity hook for `.colorinput-field:focus:not(:active) + .colorinput-preview::after`
  // in components.css, the reference's preview focus ring.
  'colorinput-field'
);

const previewClasses = ({ disabled }: { disabled: boolean }) =>
  cn(
    'box-border h-[19px] inline-block w-[35px] mr-[5px] border-2',
    disabled
      ? 'border-material-text-disabled [filter:drop-shadow(1px_1px_0px_var(--t-material-text-disabled-shadow))]'
      : 'border-material-text',
    // Identity hook for the sibling focus ring in components.css.
    'colorinput-preview'
  );

const chevronClasses = ({
  disabled,
  variant
}: {
  disabled: boolean;
  variant: 'default' | 'flat';
}) =>
  cn(
    'w-0 h-0 inline-block ml-[6px] border-x-[6px] border-x-transparent border-t-[6px]',
    disabled
      ? 'border-t-material-text-disabled [filter:drop-shadow(1px_1px_0px_var(--t-material-text-disabled-shadow))]'
      : 'border-t-material-text',
    "after:content-[''] after:box-border after:absolute after:right-[8px] after:w-[16px] after:h-[19px]",
    variant === 'flat' ? 'after:top-[6px]' : 'after:top-[8px]'
  );

const ColorInput = forwardRef<HTMLInputElement, ColorInputProps>(
  (
    {
      value,
      defaultValue,
      onChange = noOp,
      disabled = false,
      variant = 'default',
      ...otherProps
    },
    ref
  ) => {
    const [valueDerived, setValueState] = useControlledOrUncontrolled({
      defaultValue,
      onChange,
      readOnly: otherProps.readOnly ?? disabled,
      value
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const color = e.target.value;
      setValueState(color);
      onChange(e);
    };

    const color = valueDerived ?? '#008080';
    const { className, style, ...inputProps } = otherProps;
    const ariaLabel =
      otherProps['aria-label'] ??
      (otherProps['aria-labelledby'] ? undefined : 'Color');

    return (
      // we only need button styles, so we display it as a div
      <Button
        disabled={disabled}
        as='div'
        variant={variant}
        size='md'
        // The reference's Trigger is styled(StyledButton), which never receives
        // Button's `$disabled`, so its flat box keeps the canvas background even
        // when disabled instead of taking flatLight.
        className={cn('pl-[8px]', variant === 'flat' && 'bg-canvas')}
      >
        <input
          onChange={handleChange}
          readOnly={disabled}
          disabled={disabled}
          value={color}
          type='color'
          ref={ref}
          aria-label={ariaLabel}
          className={cn(colorInputClasses, className)}
          style={style}
          {...inputProps}
        />
        <div
          className={previewClasses({ disabled })}
          style={{ background: color }}
          role='presentation'
        />
        {variant === 'default' && (
          <Separator
            orientation='vertical'
            size={21}
            className='relative top-0'
          />
        )}
        <span className={chevronClasses({ disabled, variant })} />
      </Button>
    );
  }
);

ColorInput.displayName = 'ColorInput';

export { ColorInput, ColorInputProps };
