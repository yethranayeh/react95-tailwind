import React, {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { useId } from '../common/hooks/useId';
import { position as positionPopup } from '../common/position';
import { cn } from '../common/utils';
import { isReactFocusEvent, isReactMouseEvent } from '../common/utils/events';
import { CommonStyledProps } from '../types';

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

type TooltipProps = {
  children: React.ReactNode;
  className?: string;
  disableFocusListener?: boolean;
  disableMouseListener?: boolean;
  enterDelay?: number;
  leaveDelay?: number;
  onBlur?: React.FocusEventHandler<HTMLDivElement>;
  onClose?: (
    event: React.FocusEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
  ) => void;
  onFocus?: React.FocusEventHandler<HTMLDivElement>;
  onMouseEnter?: React.MouseEventHandler<HTMLDivElement>;
  onMouseLeave?: React.MouseEventHandler<HTMLDivElement>;
  onOpen?: (
    event: React.FocusEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
  ) => void;
  style?: React.CSSProperties;
  text: string;
  position?: TooltipPosition;
} & Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  'onBlur' | 'onClose' | 'onFocus' | 'onMouseEnter' | 'onMouseLeave' | 'onOpen'
> &
  CommonStyledProps;

/*
 * The four placement sets are the hidden-state spelling only: they keep the
 * tip's computed styles identical to the reference at rest. While shown, the
 * positioning engine writes inline `position: fixed` and inset, so applying a
 * transform here would shift the tip a second time.
 */
const placementClasses: Record<TooltipPosition, string> = {
  top: '[top:-4px] [left:50%] [transform:translate(-50%,-100%)]',
  bottom: '[bottom:-4px] [left:50%] [transform:translate(-50%,100%)]',
  left: '[left:-4px] [top:50%] [transform:translate(-100%,-50%)]',
  right: '[right:-4px] [top:50%] [transform:translate(100%,-50%)]'
};

const focusableSelector =
  'a[href], button, input, select, textarea, summary, [contenteditable="true"], [tabindex]';

const Tooltip = forwardRef<HTMLSpanElement, TooltipProps>(
  (
    {
      className,
      children,
      disableFocusListener = false,
      disableMouseListener = false,
      enterDelay = 1000,
      leaveDelay = 0,
      id,
      onBlur,
      onClose,
      onFocus,
      onMouseEnter,
      onMouseLeave,
      onOpen,
      style,
      text,
      position = 'top',
      ...otherProps
    },
    ref
  ) => {
    const [show, setShow] = useState(false);
    const [hasFocusableChild, setHasFocusableChild] = useState(false);
    const openTimer = useRef<number | undefined>(undefined);
    const closeTimer = useRef<number | undefined>(undefined);
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const tipRef = useRef<HTMLSpanElement | null>(null);
    const tipId = useId(id);

    const isUsingFocus = !disableFocusListener;
    const isUsingMouse = !disableMouseListener;

    const handleTipRef = useCallback(
      (node: HTMLSpanElement | null) => {
        tipRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );

    const handleOpen = (
      event: React.FocusEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
    ) => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);

      openTimer.current = window.setTimeout(() => {
        setShow(true);

        onOpen?.(event);
      }, enterDelay);
    };

    const handleEnter = (
      event: React.FocusEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
    ) => {
      if (isReactFocusEvent(event)) {
        onFocus?.(event);
      } else if (isReactMouseEvent(event)) {
        onMouseEnter?.(event);
      }

      handleOpen(event);
    };

    const handleClose = (
      event: React.FocusEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
    ) => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);

      closeTimer.current = window.setTimeout(() => {
        setShow(false);

        onClose?.(event);
      }, leaveDelay);
    };

    const handleLeave = (
      event: React.FocusEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
    ) => {
      if (isReactFocusEvent(event)) {
        onBlur?.(event);
      } else if (isReactMouseEvent(event)) {
        onMouseLeave?.(event);
      }

      handleClose(event);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'Escape') {
        return;
      }

      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
      openTimer.current = undefined;
      closeTimer.current = undefined;

      setShow(false);
    };

    useEffect(
      () => () => {
        window.clearTimeout(openTimer.current);
        window.clearTimeout(closeTimer.current);
      },
      []
    );

    /*
     * The wrapper itself is the trigger only when no focusable element sits
     * among its children. Detection runs after commit and the result is state,
     * so a re-render between commits cannot put the wrapper's attributes back.
     */
    useLayoutEffect(() => {
      const wrapper = wrapperRef.current;
      if (!wrapper) {
        return undefined;
      }

      const tip = tipRef.current;
      const trigger = Array.from(
        wrapper.querySelectorAll<HTMLElement>(focusableSelector)
      ).find(element => {
        if (tip && (element === tip || tip.contains(element))) {
          return false;
        }
        if (element.getAttribute('tabindex') === '-1') {
          return false;
        }
        if ((element as HTMLButtonElement).disabled) {
          return false;
        }
        return true;
      });

      if (!trigger) {
        setHasFocusableChild(false);
        return undefined;
      }

      const originalDescribedBy = trigger.getAttribute('aria-describedby');
      const tokens = (originalDescribedBy ?? '').split(/\s+/).filter(Boolean);
      if (!tokens.includes(tipId)) {
        tokens.push(tipId);
      }
      trigger.setAttribute('aria-describedby', tokens.join(' '));
      setHasFocusableChild(true);

      return () => {
        if (originalDescribedBy === null) {
          trigger.removeAttribute('aria-describedby');
        } else {
          trigger.setAttribute('aria-describedby', originalDescribedBy);
        }
      };
    }, [children, tipId]);

    useLayoutEffect(() => {
      if (!show) {
        return undefined;
      }

      const wrapper = wrapperRef.current;
      const tip = tipRef.current;
      if (!wrapper || !tip) {
        return undefined;
      }

      return positionPopup(wrapper, tip, {
        align: 'center',
        side: position,
        sideOffset: 4
      });
    }, [position, show]);

    // set callbacks for onBlur and onFocus, unless disableFocusListener is true
    const blurCb = isUsingFocus ? handleLeave : undefined;
    const focusCb = isUsingFocus ? handleEnter : undefined;

    // set callbacks for onMouseEnter and onMouseLeave, unless disableMouseListener is true
    const mouseEnterCb = isUsingMouse ? handleEnter : undefined;
    const mouseLeaveCb = isUsingMouse ? handleLeave : undefined;

    // set the wrapper's tabIndex for focus events, unless disableFocusListener is true
    const tabIndex = isUsingFocus && !hasFocusableChild ? 0 : undefined;

    return (
      <div
        aria-describedby={hasFocusableChild ? undefined : tipId}
        className={cn('relative inline-block whitespace-nowrap')}
        data-testid='tooltip-wrapper'
        onBlur={blurCb}
        onFocus={focusCb}
        onKeyDown={handleKeyDown}
        onMouseEnter={mouseEnterCb}
        onMouseLeave={mouseLeaveCb}
        ref={wrapperRef}
        tabIndex={tabIndex}
      >
        <span
          className={cn(
            'absolute z-[1] box-content p-1 border-2 border-border-darkest bg-tooltip text-center text-[1rem] [box-shadow:var(--shadow-tooltip)]',
            show ? 'block' : 'hidden',
            !show && placementClasses[position],
            className
          )}
          data-testid='tooltip'
          id={tipId}
          ref={handleTipRef}
          role='tooltip'
          style={style}
          {...otherProps}
        >
          {text}
        </span>
        {children}
      </div>
    );
  }
);

Tooltip.displayName = 'Tooltip';

export { Tooltip, TooltipProps };
