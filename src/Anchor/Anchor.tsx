import React, { forwardRef } from 'react';

import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type AnchorProps = {
  children: React.ReactNode;
  underline?: boolean;
} & React.AnchorHTMLAttributes<HTMLAnchorElement> &
  CommonStyledProps;

/*
 * The reference `StyledAnchor`: `color: theme.anchor`, `font-size: inherit`,
 * underlined unless `underline={false}`, and `:visited` in `theme.anchorVisited`.
 * `box-content` restores the reference's content-box against preflight, since the
 * reference never sets `box-sizing` on the anchor.
 */
const anchorClasses = ({ underline }: { underline: boolean }) =>
  cn(
    'box-content text-anchor text-[length:inherit] visited:text-anchor-visited',
    underline ? 'underline' : 'no-underline'
  );

const Anchor = forwardRef<HTMLAnchorElement, AnchorProps>(
  ({ children, underline = true, className, ...otherProps }: AnchorProps, ref) => {
    return (
      <a
        ref={ref}
        className={cn(anchorClasses({ underline }), className)}
        {...otherProps}
      >
        {children}
      </a>
    );
  }
);

Anchor.displayName = 'Anchor';

export { Anchor };
export type { AnchorProps };
