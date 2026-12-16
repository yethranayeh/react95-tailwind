import React from 'react';

import { createHatchedBackground } from '../common';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type DigitProps = {
  pixelSize?: number;
  digit?: number | string;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const segments = [
  'horizontal top',
  'center',
  'horizontal bottom',
  'vertical top left',
  'vertical top right',
  'vertical bottom left',
  'vertical bottom right'
];

const digitActiveSegments = [
  [1, 0, 1, 1, 1, 1, 1], // 0
  [0, 0, 0, 0, 1, 0, 1], // 1
  [1, 1, 1, 0, 1, 1, 0], // 2
  [1, 1, 1, 0, 1, 0, 1], // 3
  [0, 1, 0, 1, 1, 0, 1], // 4
  [1, 1, 1, 1, 0, 0, 1], // 5
  [1, 1, 1, 1, 0, 1, 1], // 6
  [1, 0, 0, 0, 1, 0, 1], // 7
  [1, 1, 1, 1, 1, 1, 1], // 8
  [1, 1, 1, 1, 1, 0, 1] // 9
];

const inactiveClasses = cn(
  createHatchedBackground(),
  '[--w95-hatch-color:var(--react95-digit-bg-color)]',
  '[--w95-hatch-background:var(--react95-digit-secondary-color)]',
  '[--w95-hatch-pixel:var(--digit-pixel)]'
);

function Digit({
  digit = 0,
  pixelSize = 2,
  className,
  style,
  ...otherProps
}: DigitProps) {
  const segmentClasses = digitActiveSegments[Number(digit)].map((isActive, i) =>
    isActive ? `${segments[i]} active` : `${segments[i]} ${inactiveClasses}`
  );
  return (
    <div
      {...otherProps}
      aria-hidden="true"
      className={cn('digit-wrapper', className)}
      style={
        {
          ...style,
          '--digit-pixel': `${pixelSize}px`,
          '--react95-digit-primary-color': '#ff0102',
          '--react95-digit-secondary-color': '#740201',
          '--react95-digit-bg-color': '#000000'
        } as React.CSSProperties
      }
    >
      {segmentClasses.map((className, i) => (
        <span className={className} key={i} />
      ))}
    </div>
  );
}

export { Digit, DigitProps };
