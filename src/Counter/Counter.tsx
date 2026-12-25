import React, { forwardRef, useMemo } from 'react';

import { createBorderStyles } from '../common';
import { cn } from '../common/utils';
import { CommonStyledProps, Sizes } from '../types';
import { Digit } from './Digit';

type CounterProps = {
  minLength?: number;
  size?: Sizes | 'xl';
  value?: number;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const pixelSizes = {
  sm: 1,
  md: 2,
  lg: 3,
  xl: 4
};

const Counter = forwardRef<HTMLDivElement, CounterProps>(
  (
    {
      value = 0,
      minLength = 3,
      size = 'md',
      className,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      ...otherProps
    },
    ref
  ) => {
    const digits = useMemo(
      () => value.toString().padStart(minLength, '0').split(''),
      [minLength, value]
    );
    const hasLabel = ariaLabel !== undefined || ariaLabelledBy !== undefined;
    return (
      <div
        ref={ref}
        role="img"
        aria-label={hasLabel ? ariaLabel : String(value)}
        aria-labelledby={ariaLabelledBy}
        className={cn(
          createBorderStyles({ style: 'status' }),
          'inline-flex bg-black box-content select-none',
          className
        )}
        {...otherProps}
      >
        {digits.map((digit, i) => (
          <Digit digit={digit} pixelSize={pixelSizes[size]} key={i} />
        ))}
      </div>
    );
  }
);

Counter.displayName = 'Counter';

export { Counter, CounterProps };
