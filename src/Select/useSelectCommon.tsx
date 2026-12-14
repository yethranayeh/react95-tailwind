import React, { forwardRef, useMemo } from 'react';

import { Button } from '../Button/Button';
import { cn } from '../common/utils';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';

import {
  defaultSelectWrapperClasses,
  dropdownButtonClasses,
  dropdownIconClasses,
  flatSelectWrapperClasses
} from './Select.styles';

import { SelectCommonProps, SelectOption } from './Select.types';

const emptyArray: [] = [];

type SelectWrapperProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The reference's transient `$disabled`: it paints, and never reaches the DOM. */
  disabled?: boolean;
  shadow?: boolean;
};

const DefaultSelectWrapper = forwardRef<HTMLDivElement, SelectWrapperProps>(
  ({ children, className, disabled, shadow, ...otherProps }, ref) => (
    <div
      className={cn(
        defaultSelectWrapperClasses({ disabled, shadow }),
        className
      )}
      ref={ref}
      {...otherProps}
    >
      {children}
    </div>
  )
);

DefaultSelectWrapper.displayName = 'SelectWrapper';

const FlatSelectWrapper = forwardRef<HTMLDivElement, SelectWrapperProps>(
  ({ children, className, disabled, ...otherProps }, ref) => (
    <div
      className={cn(flatSelectWrapperClasses({ disabled }), className)}
      ref={ref}
      {...otherProps}
    >
      {children}
    </div>
  )
);

FlatSelectWrapper.displayName = 'FlatSelectWrapper';

export const useSelectCommon = <T,>({
  className,
  defaultValue,
  disabled,
  native,
  onChange,
  options: optionsProp = emptyArray,
  readOnly,
  style,
  value: valueProp,
  variant,
  width
}: { native: boolean } & SelectCommonProps<T>) => {
  const options = useMemo(
    () => optionsProp.filter(Boolean) as SelectOption<T>[],
    [optionsProp]
  );

  const [value, setValue] = useControlledOrUncontrolled({
    defaultValue: defaultValue ?? options?.[0]?.value,
    onChange,
    readOnly,
    value: valueProp
  });

  const isEnabled = !(disabled || readOnly);

  const wrapperProps: React.HTMLAttributes<HTMLDivElement> = useMemo(
    () => ({
      className,
      style: { ...style, width }
    }),
    [className, style, width]
  );

  const DropdownButton = useMemo(
    () => (
      <Button
        aria-hidden='true'
        as='div'
        className={dropdownButtonClasses({ disabled, native, variant })}
        data-testid='select-button'
        tabIndex={-1}
        type='button'
        variant={variant === 'flat' ? 'flat' : 'raised'}
      >
        <span
          className={dropdownIconClasses({ disabled })}
          data-testid='select-icon'
        />
      </Button>
    ),
    [disabled, native, variant]
  );

  const Wrapper = useMemo(
    () => (variant === 'flat' ? FlatSelectWrapper : DefaultSelectWrapper),
    [variant]
  );

  return useMemo(
    () => ({
      isEnabled,
      options,
      value,
      setValue,
      wrapperProps,
      DropdownButton,
      Wrapper
    }),
    [DropdownButton, Wrapper, isEnabled, options, setValue, value, wrapperProps]
  );
};
