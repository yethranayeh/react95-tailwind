import React, { forwardRef } from 'react';

import { cn, getSize } from '../common/utils';
import { CommonStyledProps } from '../types';

import base64hourglass from './base64hourglass';
import base64hourglassStill from './base64hourglassStill';

type HourglassProps = {
  size?: string | number;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const stillStyles = {
  '--hourglass-animated': base64hourglass,
  '--hourglass-still': base64hourglassStill
} as React.CSSProperties;

const Hourglass = forwardRef<HTMLSpanElement, HourglassProps>(
  ({ size = 30, className, style, ...otherProps }, ref) => {
    return (
      <div
        ref={ref as unknown as React.Ref<HTMLDivElement>}
        className={cn('inline-block box-content', className)}
        style={{ width: getSize(size), height: getSize(size), ...style }}
        {...otherProps}
      >
        <span
          className='hourglass-image box-content block h-full w-full'
          style={stillStyles}
        />
      </div>
    );
  }
);

Hourglass.displayName = 'Hourglass';

export { Hourglass };
export type { HourglassProps };
