import React, { forwardRef } from 'react';

import { cn, getSize } from '../common/utils';
import { CommonStyledProps } from '../types';

type FlexProps = {
  children?: React.ReactNode;
  direction?: 'row' | 'column';
  wrap?: 'wrap' | 'nowrap';
  justify?:
    | 'flex-start'
    | 'flex-end'
    | 'center'
    | 'space-between'
    | 'space-around';
  align?: 'flex-start' | 'flex-end' | 'center' | 'baseline' | 'stretch';
  alignContent?:
    | 'flex-start'
    | 'flex-end'
    | 'center'
    | 'space-between'
    | 'space-around'
    | 'stretch';
  gap?: string | number;
  grow?: boolean;
  padding?: string | number;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

type Direction = NonNullable<FlexProps['direction']>;
type Wrap = NonNullable<FlexProps['wrap']>;
type Justify = NonNullable<FlexProps['justify']>;
type Align = NonNullable<FlexProps['align']>;
type AlignContent = NonNullable<FlexProps['alignContent']>;

const directionClasses: Record<Direction, string> = {
  row: 'flex-row',
  column: 'flex-col'
};

const wrapClasses: Record<Wrap, string> = {
  wrap: 'flex-wrap',
  nowrap: 'flex-nowrap'
};

const justifyClasses: Record<Justify, string> = {
  'flex-start': 'justify-start',
  'flex-end': 'justify-end',
  center: 'justify-center',
  'space-between': 'justify-between',
  'space-around': 'justify-around'
};

const alignClasses: Record<Align, string> = {
  'flex-start': 'items-start',
  'flex-end': 'items-end',
  center: 'items-center',
  baseline: 'items-baseline',
  stretch: 'items-stretch'
};

const alignContentClasses: Record<AlignContent, string> = {
  'flex-start': 'content-start',
  'flex-end': 'content-end',
  center: 'content-center',
  'space-between': 'content-between',
  'space-around': 'content-around',
  stretch: 'content-stretch'
};

/*
 * Ported from the portfolio's `src/components/Styled/Flex.tsx` +
 * `Flex.module.scss`. Defaults mirror it exactly, notably `align` and
 * `alignContent` at `flex-start` (unlike CSS's `stretch` / `normal`). `gap` and
 * `padding` are applied inline only when passed, so consumer `className`
 * spacing utilities are not clobbered.
 */
const Flex = forwardRef<HTMLDivElement, FlexProps>(
  (
    {
      children,
      as: Component = 'div',
      direction = 'row',
      wrap = 'nowrap',
      justify = 'flex-start',
      align = 'flex-start',
      alignContent = 'flex-start',
      gap,
      grow = false,
      padding,
      className,
      style,
      ...otherProps
    },
    ref
  ) => {
    const gapStyle: React.CSSProperties =
      gap !== undefined ? { gap: getSize(gap) } : {};
    const paddingStyle: React.CSSProperties =
      padding !== undefined ? { padding: getSize(padding) } : {};

    return (
      <Component
        ref={ref}
        className={cn(
          'flex',
          directionClasses[direction],
          wrapClasses[wrap],
          justifyClasses[justify],
          alignClasses[align],
          alignContentClasses[alignContent],
          grow && 'flex-1 min-w-0 min-h-0',
          className
        )}
        style={{ ...gapStyle, ...paddingStyle, ...style }}
        {...otherProps}
      >
        {children}
      </Component>
    );
  }
);

Flex.displayName = 'Flex';

export { Flex };
export type { FlexProps };
