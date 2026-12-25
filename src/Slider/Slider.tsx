// helper functions and event handling basically copied from Material UI (https://github.com/mui-org/material-ui) Slider component
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import {
  createBorderStyles,
  createBoxStyles,
  createDisabledTextStyles,
  createFlatBoxStyles,
  createHatchedBackground
} from '../common';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import useEventCallback from '../common/hooks/useEventCallback';
import useForkRef from '../common/hooks/useForkRef';
import { useIsFocusVisible } from '../common/hooks/useIsFocusVisible';
import { clamp, cn, getSize, roundValueToStep } from '../common/utils';
import { CommonStyledProps } from '../types';

export type SliderOnChangeHandler = (value: number) => void;

type SliderProps = {
  defaultValue?: number;
  disabled?: boolean;
  marks?: boolean | { label?: string; value: number }[];
  max?: number;
  min?: number;
  name?: string;
  onChange?: SliderOnChangeHandler;
  onChangeCommitted?: SliderOnChangeHandler;
  onMouseDown?: (event: React.MouseEvent<HTMLDivElement>) => void;
  orientation?: 'horizontal' | 'vertical';
  size?: string | number;
  step?: number | null;
  value?: number;
  variant?: 'default' | 'flat';
} & Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange' | 'onMouseDown'
> &
  CommonStyledProps;

function percentToValue(percent: number, min: number, max: number) {
  return (max - min) * percent + min;
}

function trackFinger(
  event: MouseEvent | React.MouseEvent<HTMLDivElement> | TouchEvent,
  touchId: number | undefined
) {
  if (touchId !== undefined && 'changedTouches' in event) {
    for (let i = 0; i < event.changedTouches.length; i += 1) {
      const touch = event.changedTouches[i];
      if (touch.identifier === touchId) {
        return {
          x: touch.clientX,
          y: touch.clientY
        };
      }
    }

    return false;
  }

  if ('clientX' in event) {
    return {
      x: event.clientX,
      y: event.clientY
    };
  }

  return false;
}

function ownerDocument(node?: Element | null) {
  return (node && node.ownerDocument) || document;
}

function findClosest(values: number[], currentValue: number) {
  const { index: closestIndex } =
    values.reduce<{
      distance: number;
      index: number;
    } | null>((acc, value, index) => {
      const distance = Math.abs(currentValue - value);

      if (
        acc === null ||
        distance < acc.distance ||
        distance === acc.distance
      ) {
        return {
          distance,
          index
        };
      }

      return acc;
    }, null) ?? {};

  return closestIndex ?? -1;
}

const wrapperClasses = ({
  disabled,
  focused,
  hasMarks,
  orientation
}: {
  disabled: boolean;
  focused: boolean;
  hasMarks: boolean;
  orientation: 'horizontal' | 'vertical';
}) =>
  cn(
    // The reference wrapper computes content-box; preflight would make it border-box.
    'box-content relative inline-block touch-none',
    orientation === 'vertical' ? 'mr-[1.5rem]' : 'mb-[1.5rem]',
    disabled ? 'pointer-events-none' : 'pointer-events-auto',
    'slider-wrapper',
    orientation === 'vertical' && 'slider-wrapper-vertical',
    hasMarks && 'slider-wrapper-marks',
    focused && 'slider-focused'
  );

const grooveClasses = ({
  orientation,
  variant
}: {
  orientation: 'horizontal' | 'vertical';
  variant: 'default' | 'flat';
}) =>
  cn(
    'inset-surface absolute',
    orientation === 'vertical'
      ? 'bottom-0 left-1/2 h-full w-[8px] [transform:translateX(-50%)]'
      : 'left-0 top-1/2 h-[8px] w-full [transform:translateY(-50%)]',
    variant === 'flat' && 'slider-groove-flat'
  );

const thumbClasses = ({
  disabled,
  orientation,
  variant
}: {
  disabled: boolean;
  orientation: 'horizontal' | 'vertical';
  variant: 'default' | 'flat';
}) =>
  cn(
    'relative',
    orientation === 'vertical'
      ? 'right-[2px] h-[18px] w-[32px] [transform:translateY(-50%)]'
      : 'top-[2px] h-[32px] w-[18px] [transform:translateX(-50%)]',
    variant === 'flat'
      ? cn(createFlatBoxStyles(), 'bg-flat-light')
      : cn(createBoxStyles(), createBorderStyles(), 'focus:outline-none'),
    disabled &&
      createHatchedBackground({
        // The helper ignores its arguments; the texture colours come from the
        // theme variables in `.bg-hatched`.
        mainColor: 'var(--t-material)',
        secondaryColor: 'var(--t-border-lightest)'
      })
  );

const tickClasses = ({
  disabled,
  orientation
}: {
  disabled: boolean;
  orientation: 'horizontal' | 'vertical';
}) =>
  cn(
    'absolute inline-block',
    orientation === 'vertical'
      ? 'bottom-0 right-[-8px] w-[6px] border-b-2 [transform:translateY(1px)]'
      : 'bottom-[-6px] h-[6px] border-l border-r [transform:translateX(-1px)]',
    disabled
      ? cn(
          createDisabledTextStyles(),
          '[box-shadow:1px_1px_0px_var(--t-material-text-disabled-shadow)]',
          'border-material-text-disabled'
        )
      : 'border-material-text text-material-text'
  );

const markClasses = (orientation: 'horizontal' | 'vertical') =>
  cn(
    'absolute bottom-0 left-0 text-[0.875rem] leading-none select-none',
    orientation === 'vertical'
      ? '[transform:translate(8px,7px)]'
      : '[transform:translate(-0.5ch,calc(100%_+_2px))]'
  );

const Slider = forwardRef<HTMLDivElement, SliderProps>(
  (
    {
      'aria-valuetext': ariaValueText,
      className,
      defaultValue,
      disabled = false,
      marks: marksProp = false,
      max = 100,
      min = 0,
      name,
      onChange,
      onChangeCommitted,
      onMouseDown,
      orientation = 'horizontal',
      size = '100%',
      step = 1,
      style,
      value,
      variant = 'default',
      ...otherProps
    },
    ref
  ) => {
    const vertical = orientation === 'vertical';
    const [valueDerived = min, setValueState] = useControlledOrUncontrolled({
      defaultValue,
      onChange: onChange ?? onChangeCommitted,
      value
    });

    const {
      isFocusVisible,
      onBlurVisible,
      ref: focusVisibleRef
    } = useIsFocusVisible<HTMLDivElement>();
    const [focusVisible, setFocusVisible] = useState(false);
    const sliderRef = useRef<HTMLDivElement | null>(null);
    const thumbRef = useRef<HTMLSpanElement | null>(null);
    const handleFocusRef = useForkRef(focusVisibleRef, sliderRef);
    const handleRef = useForkRef(ref, handleFocusRef);

    const handleFocus = useEventCallback(
      (event: React.FocusEvent<HTMLSpanElement>) => {
        if (isFocusVisible(event)) {
          setFocusVisible(true);
        }
      }
    );

    const handleBlur = useEventCallback(() => {
      if (focusVisible !== false) {
        setFocusVisible(false);
        onBlurVisible();
      }
    });

    const touchId = useRef<number | undefined>(undefined);

    const marks = useMemo(
      () =>
        marksProp === true && Number.isFinite(step)
          ? [...Array(Math.round((max - min) / (step as number)) + 1)].map(
              (_, index) => ({
                label: undefined,
                value: min + (step as number) * index
              })
            )
          : Array.isArray(marksProp)
          ? marksProp
          : [],
      [marksProp, max, min, step]
    );

    const markLabel = marks.find(mark => mark.value === valueDerived)?.label;
    const valueText = ariaValueText ?? (markLabel || undefined);

    const handleKeyDown = useEventCallback(
      (event: React.KeyboardEvent<HTMLSpanElement>) => {
        const tenPercents = (max - min) / 10;
        const marksValues = marks.map(mark => mark.value);
        const marksIndex = marksValues.indexOf(valueDerived);
        let newValue = 0;

        switch (event.key) {
          case 'Home':
            newValue = min;
            break;
          case 'End':
            newValue = max;
            break;
          case 'PageUp':
            if (step) {
              newValue = valueDerived + tenPercents;
            }
            break;
          case 'PageDown':
            if (step) {
              newValue = valueDerived - tenPercents;
            }
            break;
          case 'ArrowRight':
          case 'ArrowUp':
            if (step) {
              newValue = valueDerived + step;
            } else {
              newValue =
                marksValues[marksIndex + 1] ||
                marksValues[marksValues.length - 1];
            }
            break;
          case 'ArrowLeft':
          case 'ArrowDown':
            if (step) {
              newValue = valueDerived - step;
            } else {
              newValue = marksValues[marksIndex - 1] || marksValues[0];
            }
            break;
          default:
            return;
        }

        // Prevent scroll of the page
        event.preventDefault();
        if (step) {
          newValue = roundValueToStep(newValue, step, min);
        }

        newValue = clamp(newValue, min, max);

        setValueState(newValue);
        setFocusVisible(true);

        onChange?.(newValue);
        onChangeCommitted?.(newValue);
      }
    );

    const getNewValue = useCallback(
      (finger: { x: number; y: number }) => {
        if (!sliderRef.current) {
          return 0;
        }
        const rect = sliderRef.current.getBoundingClientRect();

        let percent;
        if (vertical) {
          percent = (rect.bottom - finger.y) / rect.height;
        } else {
          percent = (finger.x - rect.left) / rect.width;
        }
        let newValue;

        newValue = percentToValue(percent, min, max);
        if (step) {
          newValue = roundValueToStep(newValue, step, min);
        } else {
          const marksValues = marks.map(mark => mark.value);
          const closestIndex = findClosest(marksValues, newValue);
          newValue = marksValues[closestIndex];
        }
        newValue = clamp(newValue, min, max);
        return newValue;
      },
      [marks, max, min, step, vertical]
    );

    const handleTouchMove = useEventCallback(
      (event: MouseEvent | TouchEvent) => {
        const finger = trackFinger(event, touchId.current);

        if (!finger) {
          return;
        }
        const newValue = getNewValue(finger);

        thumbRef.current?.focus();
        setValueState(newValue);
        setFocusVisible(true);

        onChange?.(newValue);
      }
    );

    const handleTouchEnd = useEventCallback(
      (event: MouseEvent | TouchEvent) => {
        const finger = trackFinger(event, touchId.current);

        if (!finger) {
          return;
        }

        const newValue = getNewValue(finger);

        onChangeCommitted?.(newValue);

        touchId.current = undefined;

        const doc = ownerDocument(sliderRef.current);
        doc.removeEventListener('mousemove', handleTouchMove);
        doc.removeEventListener('mouseup', handleTouchEnd);
        doc.removeEventListener('touchmove', handleTouchMove);
        doc.removeEventListener('touchend', handleTouchEnd);
      }
    );

    const handleMouseDown = useEventCallback(
      (event: React.MouseEvent<HTMLDivElement>) => {
        // TODO should we also pass event together with new value to callbacks? (same thing with other input components)
        onMouseDown?.(event);

        event.preventDefault();
        thumbRef.current?.focus();
        setFocusVisible(true);

        const finger = trackFinger(event, touchId.current);
        if (finger) {
          const newValue = getNewValue(finger);
          setValueState(newValue);
          onChange?.(newValue);
        }

        const doc = ownerDocument(sliderRef.current);
        doc.addEventListener('mousemove', handleTouchMove);
        doc.addEventListener('mouseup', handleTouchEnd);
      }
    );

    const handleTouchStart = useEventCallback((event: TouchEvent) => {
      // Workaround as Safari has partial support for touchAction: 'none'.
      event.preventDefault();
      const touch = event.changedTouches[0];
      if (touch != null) {
        // A number that uniquely identifies the current finger in the touch session.
        touchId.current = touch.identifier;
      }

      thumbRef.current?.focus();
      setFocusVisible(true);

      const finger = trackFinger(event, touchId.current);
      if (finger) {
        const newValue = getNewValue(finger);
        setValueState(newValue);
        onChange?.(newValue);
      }

      const doc = ownerDocument(sliderRef.current);
      doc.addEventListener('touchmove', handleTouchMove);
      doc.addEventListener('touchend', handleTouchEnd);
    });

    useEffect(() => {
      const { current: slider } = sliderRef;
      slider?.addEventListener('touchstart', handleTouchStart);
      const doc = ownerDocument(slider);

      return () => {
        slider?.removeEventListener('touchstart', handleTouchStart);
        doc.removeEventListener('mousemove', handleTouchMove);
        doc.removeEventListener('mouseup', handleTouchEnd);
        doc.removeEventListener('touchmove', handleTouchMove);
        doc.removeEventListener('touchend', handleTouchEnd);
      };
    }, [handleTouchEnd, handleTouchMove, handleTouchStart]);

    return (
      <div
        className={cn(
          wrapperClasses({
            disabled,
            focused: focusVisible,
            hasMarks: Boolean(marks.length),
            orientation
          }),
          className
        )}
        onMouseDown={handleMouseDown}
        ref={handleRef}
        style={{
          [vertical ? 'height' : 'width']: getSize(size),
          ...style
        }}
        {...otherProps}
      >
        {/* should we keep the hidden input ? */}
        <input
          disabled={disabled}
          name={name}
          type='hidden'
          value={valueDerived ?? 0}
        />
        {marks &&
          marks.map(m => (
            <span
              className={tickClasses({ disabled, orientation })}
              data-testid='tick'
              key={(m.value / (max - min)) * 100}
              style={{
                [vertical ? 'bottom' : 'left']: `${
                  ((m.value - min) / (max - min)) * 100
                }%`
              }}
            >
              {m.label && (
                <div
                  aria-hidden
                  className={markClasses(orientation)}
                  data-testid='mark'
                >
                  {m.label}
                </div>
              )}
            </span>
          ))}
        <div className={grooveClasses({ orientation, variant })} />
        <span
          aria-disabled={disabled ? true : undefined}
          aria-orientation={orientation}
          aria-valuemax={max}
          aria-valuemin={min}
          aria-valuenow={valueDerived}
          aria-valuetext={valueText}
          className={thumbClasses({ disabled, orientation, variant })}
          onBlur={handleBlur}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          ref={thumbRef}
          role='slider'
          style={{
            [vertical ? 'bottom' : 'left']: `${
              (vertical ? -100 : 0) + (100 * (valueDerived - min)) / (max - min)
            }%`
          }}
          tabIndex={disabled ? undefined : 0}
        />
      </div>
    );
  }
);

Slider.displayName = 'Slider';

export { Slider, SliderProps };
