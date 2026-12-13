import React, { forwardRef } from 'react';
import { createBorderStyles, createBoxStyles } from '../common';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';

type WindowProps = {
  children?: React.ReactNode;
  /**
   * Adds the passive resize grip in the bottom right corner. The component owns
   * the grip's paint and nothing else: no drag handling and no listeners.
   */
  resizable?: boolean;
  resizeRef?: React.Ref<HTMLSpanElement>;
  /** The same drop shadow as Frame's `shadow`; consumed here, never forwarded. */
  shadow?: boolean;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

/*
 * `createBorderStyles({ style: 'window' })` + `createBoxStyles()`. The list
 * carries `border-w95` and `border-window` together, as Frame does: `border-w95`
 * is a project class with its own tailwind-merge group, so `cn` keeps it, and
 * the bevel repeats the same 2px width and solid style it sets. `box-border` is
 * the reference's `createBoxStyles()`, so Window itself stays border-box.
 */
const windowClasses = cn(
  'relative p-[4px] text-[1rem]',
  createBorderStyles({ style: 'window' }),
  createBoxStyles()
);

const Window = forwardRef<HTMLDivElement, WindowProps>(
  (
    {
      children,
      resizable = false,
      resizeRef,
      shadow = true,
      as: Component = 'div',
      className,
      ...otherProps
    },
    ref
  ) => {
    return (
      <Component
        ref={ref}
        className={cn(windowClasses, shadow && 'frame-shadow', className)}
        {...otherProps}
      >
        {children}
        {resizable && (
          <span
            data-testid='resizeHandle'
            ref={resizeRef}
            className='window-resize-handle'
          />
        )}
      </Component>
    );
  }
);

Window.displayName = 'Window';

export { Window };
export type { WindowProps };
