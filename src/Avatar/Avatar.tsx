import React, { forwardRef } from 'react';

import { cn, getSize } from '../common/utils';
import { CommonStyledProps } from '../types';

type AvatarProps = {
  alt?: string;
  children?: React.ReactNode;
  noBorder?: boolean;
  size?: string | number;
  square?: boolean;
  src?: string;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

/*
 * The reference `StyledAvatar`: `inline-block`, `box-sizing: border-box`,
 * `object-fit: contain`, `overflow: hidden`, a size square with a 50% radius
 * (0 for `square`), the bevel border and `material` background unless
 * `noBorder`, and, without a `src`, flex-centred bold 1rem fallback children.
 * `rounded-[50%]` is used instead of `rounded-full`, which computes to 9999px.
 */
const avatarClasses = ({
  noBorder,
  square,
  src
}: {
  noBorder: boolean;
  square: boolean;
  src?: string;
}) =>
  cn(
    'box-border inline-block object-contain overflow-hidden',
    square ? 'rounded-[0]' : 'rounded-[50%]',
    !noBorder &&
      'bg-material border-t-2 border-l-2 border-b-2 border-r-2 border-t-border-dark border-l-border-dark border-b-border-lightest border-r-border-lightest',
    !src && 'flex items-center justify-around font-bold text-[1rem]'
  );

const avatarImgClasses = 'block object-contain w-full h-full';

const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  (
    {
      alt = '',
      children,
      noBorder = false,
      size = 35,
      square = false,
      src,
      className,
      style,
      ...otherProps
    },
    ref
  ) => {
    const dimension = getSize(size);

    return (
      <div
        ref={ref}
        className={cn(avatarClasses({ noBorder, square, src }), className)}
        style={{ width: dimension, height: dimension, ...style }}
        {...otherProps}
      >
        {src ? <img className={avatarImgClasses} src={src} alt={alt} /> : children}
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';

export { Avatar };
export type { AvatarProps };
