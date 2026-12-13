import React, { forwardRef, useCallback, useEffect, useRef } from 'react';

import { createInsetSurface } from '../common';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import useForkRef from '../common/hooks/useForkRef';
import { LabelText, StyledInput, StyledLabel } from '../common/SwitchBase';
import { cn, noOp } from '../common/utils';

type CheckboxProps = {
  checked?: boolean;
  className?: string;
  defaultChecked?: boolean;
  disabled?: boolean;
  indeterminate?: boolean;
  label?: number | string;
  name?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  style?: React.CSSProperties;
  value?: number | string;
  variant?: 'default' | 'flat';
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  | 'checked'
  | 'className'
  | 'defaultChecked'
  | 'disabled'
  | 'label'
  | 'name'
  | 'onChange'
  | 'style'
  | 'value'
>;

/* The reference's `sharedCheckboxStyles`. */
const sharedBoxClasses = 'w-5 h-5 flex items-center justify-around mr-2';

/*
 * The reference is `styled(StyledScrollView)` with `box-shadow: none`: the shared
 * inset surface without its shadow, and square corners.
 */
const defaultBoxClasses = (disabled: boolean) =>
  cn(
    createInsetSurface({ shadow: false }),
    sharedBoxClasses,
    disabled ? 'bg-material' : 'bg-canvas'
  );

/*
 * The reference's flat box is built from scratch, not from
 * `createFlatBoxStyles()`: 16x16 (the shared size less its 2px border), a 2px
 * `flatDark` border, no outline and no pseudo-element.
 */
const flatBoxClasses = (disabled: boolean) =>
  cn(
    'relative box-border flex items-center justify-around mr-2 w-4 h-4',
    'border-2 border-flat-dark',
    disabled ? 'bg-flat-light' : 'bg-canvas'
  );

const boxClasses = {
  flat: flatBoxClasses,
  default: defaultBoxClasses
};

/*
 * The reference's `CheckmarkIcon::after`: a 3x7 box with only its right and
 * bottom borders, rotated 45deg into a check. `after:box-content` is what the
 * reference computes (its reset sets no `box-sizing`), so its 3px borders add to
 * the 3x7 box; preflight's border-box would shrink the visible check by that
 * much and move its centre.
 */
const checkmarkClasses = (disabled: boolean) =>
  cn(
    'inline-block relative w-full h-full',
    'after:absolute after:left-1/2 after:top-[calc(50%-1px)]',
    'after:block after:box-content after:h-[7px] after:w-[3px]',
    'after:border-solid after:border-[3px] after:border-t-0 after:border-l-0',
    'after:[transform:translate(-50%,-50%)_rotate(45deg)]',
    disabled ? 'after:border-checkmark-disabled' : 'after:border-checkmark'
  );

/*
 * The reference's `IndeterminateIcon::after` is `createHatchedBackground({
 * mainColor: checkmark })` with its default transparent secondary colour, i.e.
 * two 45deg gradients over a transparent 4px tile, offset by 2px. `bg-hatched`
 * holds the same texture but lives in the components layer, so the `after:`
 * variant cannot reach it; the texture is spelled out here instead, with the
 * colour read from `--w95-hatch-color` (set on the span below, so the disabled
 * variant needs no second copy).
 */
const indeterminateClasses = cn(
  'inline-block relative w-full h-full',
  'after:block after:h-full after:w-full',
  'after:[background-image:linear-gradient(45deg,var(--w95-hatch-color)_25%,transparent_25%,transparent_75%,var(--w95-hatch-color)_75%),linear-gradient(45deg,var(--w95-hatch-color)_25%,transparent_25%,transparent_75%,var(--w95-hatch-color)_75%)]',
  'after:[background-position:0_0,2px_2px] after:[background-size:4px_4px]'
);

const hatchColorClasses = (disabled: boolean) =>
  disabled
    ? '[--w95-hatch-color:var(--t-checkmark-disabled)]'
    : '[--w95-hatch-color:var(--t-checkmark)]';

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      checked,
      className = '',
      defaultChecked = false,
      disabled = false,
      indeterminate = false,
      label = '',
      onChange = noOp,
      style = {},
      value,
      variant = 'default',
      ...otherProps
    },
    ref
  ) => {
    const [state, setState] = useControlledOrUncontrolled({
      defaultValue: defaultChecked,
      onChange,
      readOnly: otherProps.readOnly ?? disabled,
      value: checked
    });

    const handleChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        setState(event.target.checked);
        onChange(event);
      },
      [onChange, setState]
    );

    const inputRef = useRef<HTMLInputElement>(null);
    const handleInputRef = useForkRef(ref, inputRef);

    /*
     * `indeterminate` is a DOM property with no HTML attribute, and React never
     * writes it, so it is synchronised here in both directions.
     */
    useEffect(() => {
      if (inputRef.current) {
        inputRef.current.indeterminate = indeterminate;
      }
    }, [indeterminate]);

    let icon: React.ReactNode = null;
    if (indeterminate) {
      icon = (
        <span
          data-testid='indeterminateIcon'
          className={cn(indeterminateClasses, hatchColorClasses(disabled))}
        />
      );
    } else if (state) {
      icon = (
        <span
          data-testid='checkmarkIcon'
          className={checkmarkClasses(disabled)}
        />
      );
    }

    return (
      <StyledLabel $disabled={disabled} className={className} style={style}>
        <StyledInput
          disabled={disabled}
          onChange={disabled ? undefined : handleChange}
          readOnly={disabled}
          type='checkbox'
          value={value}
          checked={state}
          data-indeterminate={indeterminate}
          ref={handleInputRef}
          {...otherProps}
        />
        <div role='presentation' className={boxClasses[variant](disabled)}>
          {icon}
        </div>
        {label && <LabelText>{label}</LabelText>}
      </StyledLabel>
    );
  }
);

Checkbox.displayName = 'Checkbox';

export { Checkbox };
export type { CheckboxProps };
