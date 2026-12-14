import React, { forwardRef } from 'react';

import { createInsetSurface } from '../common';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type MonitorProps = {
  backgroundStyles?: React.CSSProperties;
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const wrapperClasses = 'relative inline-block box-content pb-[26px]';
const innerClasses = 'relative box-content';
const monitorBodyClasses = cn(
  'relative z-[1] box-border w-[195px] h-[155px] p-[12px] bg-material',
  'border-t-4 border-l-4 border-b-4 border-r-4',
  'border-t-border-lightest border-l-border-lightest border-b-border-dark border-r-border-dark',
  'outline-1 outline-dotted outline-material outline-offset-[-3px]',
  '[box-shadow:1px_1px_0_1px_var(--t-border-darkest)]',
  // Identity class: `.monitor-body::before` / `::after` in components.css paint
  // the dotted inset ring and the green indicator.
  'monitor-body'
);

const backgroundClasses = cn(createInsetSurface({ shadow: false }), 'w-full h-full');

const standClasses = cn(
  'box-border absolute top-[calc(100%_+_2px)] left-1/2 h-[10px] w-1/2 bg-material',
  '[transform:translateX(-50%)]',
  'border-l-2 border-b-2 border-r-2',
  'border-l-border-lightest border-b-border-darkest border-r-border-darkest',
  '[box-shadow:inset_0_0_0_2px_var(--t-border-dark)]',
  // Identity class: `.monitor-stand::before` / `::after` in components.css paint
  // the two platforms.
  'monitor-stand'
);

const Monitor = forwardRef<HTMLDivElement, MonitorProps>(
  ({ backgroundStyles, children, className, style, ...otherProps }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(wrapperClasses, className)}
        style={style}
        {...otherProps}
      >
        <div className={innerClasses}>
          <div className={monitorBodyClasses}>
            <div
              className={backgroundClasses}
              data-testid='background'
              style={backgroundStyles}
            >
              {children}
            </div>
          </div>
          <div className={standClasses} />
        </div>
      </div>
    );
  }
);

Monitor.displayName = 'Monitor';

export { Monitor };
export type { MonitorProps };
