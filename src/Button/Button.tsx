import React, { forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn, noOp } from '../common/utils';
import { CommonStyledProps } from '../types';

const buttonVariants = cva(
  'relative inline-flex items-center justify-center text-[1rem] leading-[normal] font-normal px-[10px] bg-material text-material-text select-none enabled:cursor-pointer button-layer',
  {
    variants: {
      variant: {
        default: 'button-bevel button-bevel-raised bg-material',
        raised: 'button-bevel button-bevel-window bg-material',
        flat: 'button-layer-flat bg-canvas border-w95 border-flat-dark outline-2 outline-transparent outline-offset-[-4px]',
        thin: 'border-w95 border-transparent bg-material',
        menu: 'border-w95 border-transparent bg-material' // deprecated
      },
      size: {
        sm: 'h-[28px] min-h-[28px]',
        md: 'h-[36px] min-h-[36px]',
        lg: 'h-[44px] min-h-[44px]'
      },
      active: {
        true: 'pt-[2px] button-active'
      },
      primary: {
        true: 'button-primary'
      },
      fullWidth: {
        true: 'w-full'
      },
      square: {
        true: ''
      },
      disabled: {
        true: 'text-disabled button-disabled'
      }
    },
    compoundVariants: [
      // Active states
      { variant: 'default', active: true, class: 'button-bevel-sunken bg-hatched' },
      {
        variant: 'raised',
        active: true,
        class: 'button-bevel-window-invert bg-hatched'
      },
      { variant: 'thin', active: true, class: 'border-thin-sunken' },
      { variant: 'menu', active: true, class: 'border-thin-sunken' },

      // Square padding
      { square: true, class: 'px-0' },

      // Square sizes
      { square: true, size: 'sm', class: 'w-[28px]' },
      { square: true, size: 'md', class: 'w-[36px]' },
      { square: true, size: 'lg', class: 'w-[44px]' },

      // Disabled states
      { variant: 'flat', disabled: true, class: 'bg-flat-light' },
      // A disabled button keeps zero top padding even when `active`
      { active: true, disabled: true, class: 'pt-0' }
    ],
    defaultVariants: {
      variant: 'default',
      size: 'md'
    }
  }
);

export type ButtonProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'disabled'
> &
  VariantProps<typeof buttonVariants> &
  CommonStyledProps & {
    children?: React.ReactNode;
  };

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant,
      size,
      active,
      disabled,
      primary,
      fullWidth,
      square,
      as: Component = 'button',
      type = 'button',
      onClick,
      onTouchStart = noOp,
      className,
      children,
      ...otherProps
    },
    ref
  ) => {
    return (
      <Component
        ref={ref}
        type={type}
        disabled={disabled ?? undefined}
        onClick={disabled ? undefined : onClick}
        onTouchStart={onTouchStart}
        className={cn(
          buttonVariants({
            variant,
            size,
            active,
            disabled,
            primary,
            fullWidth,
            square
          }),
          className
        )}
        {...otherProps}
      >
        {children}
      </Component>
    );
  }
);

Button.displayName = 'Button';

/**
 * @deprecated Plain alias of `Button` kept for 1.0. It is not a
 * styled-component, so `.extend`, `.attrs` and `.withComponent` do not exist;
 * compose through `className` instead.
 */
const StyledButton = Button;

export { Button, StyledButton };
