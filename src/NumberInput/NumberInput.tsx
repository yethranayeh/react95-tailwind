import React, { forwardRef, useCallback } from 'react';

import { Button } from '../Button/Button';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import { clamp, cn, getSize } from '../common/utils';
import { TextInput } from '../TextInput/TextInput';
import { CommonStyledProps } from '../types';

type NumberInputProps = {
  className?: string;
  defaultValue?: number;
  disabled?: boolean;
  max?: number;
  min?: number;
  readOnly?: boolean;
  step?: number;
  onChange?: (value: number) => void;
  style?: React.CSSProperties;
  value?: number;
  variant?: 'default' | 'flat';
  width?: string | number;
} & CommonStyledProps;

/*
 * These overrides stay inline because Tailwind emits `min-h-0` and `p-0`
 * before Button's own `min-h-[36px]` and `px-[10px]`, so the utilities would
 * lose the cascade. The reference styled(Button) sets them unconditionally.
 */
const stepperButtonStyle = (
  variant: 'default' | 'flat'
): React.CSSProperties => ({
  width: '30px',
  padding: 0,
  minHeight: 0,
  flexShrink: 0,
  height: variant === 'flat' ? 'calc(50% - 1px)' : '50%'
});

const iconClasses = ({
  disabled,
  invert
}: {
  disabled: boolean;
  invert?: boolean;
}) =>
  cn(
    'w-0 h-0 inline-block border-x-[4px] border-x-transparent',
    invert ? 'border-b-[4px]' : 'border-t-[4px]',
    invert
      ? disabled
        ? 'border-b-material-text-disabled'
        : 'border-b-material-text'
      : disabled
        ? 'border-t-material-text-disabled'
        : 'border-t-material-text',
    disabled &&
      '[filter:drop-shadow(1px_1px_0px_var(--t-material-text-disabled-shadow))]'
  );

const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      className,
      defaultValue,
      disabled = false,
      max,
      min,
      onChange,
      readOnly,
      step = 1,
      style,
      value,
      variant = 'default',
      width,
      ...otherProps
    },
    ref
  ) => {
    const [valueDerived, setValueState] = useControlledOrUncontrolled({
      defaultValue,
      onChange,
      readOnly,
      value
    });

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = parseFloat(e.target.value);
        setValueState(newValue);
      },
      [setValueState]
    );

    const handleClick = useCallback(
      (delta: number) => {
        const newValue = clamp(
          parseFloat(((valueDerived ?? 0) + delta).toFixed(2)),
          min ?? null,
          max ?? null
        );

        setValueState(newValue);

        onChange?.(newValue);
      },
      [max, min, onChange, setValueState, valueDerived]
    );

    const onBlur = useCallback(() => {
      if (valueDerived !== undefined) {
        onChange?.(valueDerived);
      }
    }, [onChange, valueDerived]);

    const stepUp = useCallback(() => {
      handleClick(step);
    }, [handleClick, step]);

    const stepDown = useCallback(() => {
      handleClick(-step);
    }, [handleClick, step]);

    const buttonVariant = variant === 'flat' ? 'flat' : 'raised';
    const stepperDisabled = disabled || Boolean(readOnly);

    return (
      <div
        className={cn('inline-flex items-center box-content', className)}
        style={{
          ...style,
          width: width !== undefined ? getSize(width) : 'auto'
        }}
        {...otherProps}
      >
        <TextInput
          value={valueDerived}
          variant={variant}
          onChange={handleInputChange}
          disabled={disabled}
          type='number'
          readOnly={readOnly}
          ref={ref}
          fullWidth
          onBlur={onBlur}
        />
        <div
          className={cn(
            'flex flex-col flex-nowrap justify-between',
            // blockSizes.md is 36px; Tailwind only scans literal class names.
            variant === 'flat'
              ? 'h-[calc(36px_-_4px)]'
              : 'h-[36px] ml-[2px]'
          )}
        >
          <Button
            data-testid='increment'
            type='button'
            aria-label='Increment value'
            variant={buttonVariant}
            disabled={stepperDisabled}
            onClick={stepUp}
            style={stepperButtonStyle(variant)}
          >
            <span className={iconClasses({ disabled: stepperDisabled, invert: true })} />
          </Button>
          <Button
            data-testid='decrement'
            type='button'
            aria-label='Decrement value'
            variant={buttonVariant}
            disabled={stepperDisabled}
            onClick={stepDown}
            style={stepperButtonStyle(variant)}
          >
            <span className={iconClasses({ disabled: stepperDisabled })} />
          </Button>
        </div>
      </div>
    );
  }
);

NumberInput.displayName = 'NumberInput';

export { NumberInput, NumberInputProps };
