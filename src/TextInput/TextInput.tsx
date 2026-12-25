import React, { forwardRef, useMemo, useRef } from 'react';
import {
  createDisabledTextStyles,
  createFlatBoxStyles,
  createInsetSurface,
  createScrollbars
} from '../common';
import useForkRef from '../common/hooks/useForkRef';
import { cn, noOp } from '../common/utils';
import { Scrollbars } from '../Scrollbars';
import { CommonStyledProps } from '../types';

type TextInputInputProps = {
  multiline?: false | undefined;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  /** @default text */
  type?: React.HTMLInputTypeAttribute;
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'className' | 'disabled' | 'style' | 'type'
>;

type TextInputTextAreaProps = {
  multiline: true;
  onChange?: React.ChangeEventHandler<HTMLTextAreaElement>;
} & Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  'className' | 'disabled' | 'style' | 'type'
>;

type TextInputProps = {
  className?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  multiline?: boolean;
  shadow?: boolean;
  style?: React.CSSProperties;
  variant?: 'default' | 'flat';
  /**
   * 'native' keeps the browser's scrollbar (styled by CSS where supported).
   * Multiline fields can opt into 'drawn' for the JS Win95 scrollbars overlay.
   */
  scrollbars?: 'native' | 'drawn';
} & (TextInputInputProps | TextInputTextAreaProps) &
  CommonStyledProps;

/*
 * The reference's `sharedWrapperStyles`, on both variants. `min-height` is
 * `blockSizes.md` from `common/system.js`, which is 36px -- not the field's own
 * literal 27px -- and the width comes from `fullWidth`. Both are literals here
 * because Tailwind only scans classes that appear in the source.
 */
const sharedWrapperClasses = 'flex items-center min-h-[36px]';

/*
 * The reference's `Wrapper` is `styled(StyledScrollView)` with no scroll region of
 * its own, which is exactly `createInsetSurface` (the shared inset style) plus the
 * `$disabled` background. `shadow` feeds the surface's inner shadow and is consumed.
 */
const defaultWrapperClasses = ({
  disabled,
  fullWidth,
  shadow
}: {
  disabled: boolean;
  fullWidth?: boolean;
  shadow?: boolean;
}) =>
  cn(
    createInsetSurface({ shadow }),
    sharedWrapperClasses,
    fullWidth ? 'w-full' : '',
    disabled ? 'bg-material' : 'bg-canvas'
  );

/*
 * `createFlatBoxStyles()` already carries `position: relative`. Its background is
 * `flatLight` while disabled and `canvas` otherwise; the helper has no such switch,
 * so the disabled case is the `bg-flat-light` class (as in Button).
 */
const flatWrapperClasses = ({
  disabled,
  fullWidth
}: {
  disabled: boolean;
  fullWidth?: boolean;
}) =>
  cn(
    createFlatBoxStyles(),
    sharedWrapperClasses,
    fullWidth ? 'w-full' : '',
    disabled && 'bg-flat-light'
  );

/* The reference's `sharedInputStyles`, plus the per-element padding and scrollbars. */
// `leading-[normal]` is not in the reference's `sharedInputStyles` because the
// reference needs no declaration for it: neither its reset nor the styled template layer
// gives a control a `line-height`, so the field computes `normal`. Preflight's
// `font: inherit` on form controls passes the document's 1.5 down instead, which
// changes `rows`-derived textarea heights (70px vs 88px) and moves the text in every
// field, so the untouched value is spelled out.
const sharedInputClasses = cn(
  'block box-border w-full h-full outline-none border-none bg-transparent',
  'text-[1rem] leading-[normal] min-h-[27px] [font-family:inherit] text-canvas-text',
  // Identity class: `.textinput-field::placeholder` in components.css is the
  // unlayered rule that puts the placeholder back on the UA colour.
  'textinput-field'
);

const fieldClasses = ({
  disabled,
  variant,
  multiline
}: {
  disabled: boolean;
  variant: 'default' | 'flat';
  multiline?: boolean;
}) =>
  cn(
    sharedInputClasses,
    multiline ? 'p-[8px] resize-none' : 'px-[8px]',
    multiline && createScrollbars(variant),
    disabled && variant !== 'flat' && createDisabledTextStyles()
  );

const TextInput = forwardRef<
  HTMLInputElement | HTMLTextAreaElement,
  TextInputProps
>(
  (
    {
      className,
      disabled = false,
      fullWidth,
      onChange = noOp,
      shadow = true,
      style,
      variant = 'default',
      scrollbars = 'native',
      as,
      ...otherProps
    },
    ref
  ) => {
    const fieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(
      null
    );
    const handleFieldRef = useForkRef(ref, fieldRef);
    const drawnMultiline = Boolean(otherProps.multiline) && scrollbars === 'drawn';

    const field = useMemo(() => {
      const inputClasses = fieldClasses({
        disabled,
        variant,
        multiline: otherProps.multiline
      });

      if (otherProps.multiline) {
        const TextArea: React.ElementType = as ?? 'textarea';

        return (
          <TextArea
            disabled={disabled}
            onChange={disabled ? undefined : onChange}
            readOnly={disabled}
            ref={handleFieldRef}
            className={inputClasses}
            {...otherProps}
          />
        );
      }

      const Input: React.ElementType = as ?? 'input';

      return (
        <Input
          disabled={disabled}
          onChange={disabled ? undefined : onChange}
          readOnly={disabled}
          ref={handleFieldRef}
          type={otherProps.type ?? 'text'}
          className={inputClasses}
          {...otherProps}
        />
      );
    }, [as, disabled, handleFieldRef, onChange, otherProps, variant]);

    // The wrapper is already positioned by the library's own classes
    // (.inset-surface / createFlatBoxStyles); no app positioning or extra class.
    return (
      <div
        data-testid={variant === 'flat' ? 'variant-flat' : 'variant-default'}
        className={cn(
          variant === 'flat'
            ? flatWrapperClasses({ disabled, fullWidth })
            : defaultWrapperClasses({ disabled, fullWidth, shadow }),
          className
        )}
        style={style}
      >
        {field}
        {drawnMultiline && (
          // Default wrapper: border 2 + padding 2 (inset-surface); flat: border
          // 2 and no padding. inset is relative to the wrapper's padding box.
          <Scrollbars
            target={fieldRef}
            variant={variant}
            style={{ inset: variant === 'flat' ? 0 : 2 }}
          />
        )}
      </div>
    );
  }
);

TextInput.displayName = 'TextInput';

export { TextInput };
export type { TextInputProps };
