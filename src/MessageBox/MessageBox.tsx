import React, {
  forwardRef,
  useLayoutEffect,
  useMemo,
  useRef
} from 'react';
import { cva } from 'class-variance-authority';

import { Button } from '../Button';
import useForkRef from '../common/hooks/useForkRef';
import { useId } from '../common/hooks/useId';
import { cn, KEYBOARD_KEY_CODES } from '../common/utils';
import { CommonStyledProps } from '../types';
import { Window, WindowHeader } from '../Window';

const messageBoxVariants = cva('flex p-[8px] overflow-auto z-50', {
  variants: {
    placement: {
      page: 'fixed inset-0',
      window: 'absolute inset-0'
    }
  },
  defaultVariants: {
    placement: 'page'
  }
});

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[contenteditable="true"]',
  '[tabindex]'
].join(', ');

const getFocusable = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(focusableSelector)).filter(
    element => element.tabIndex >= 0 && !element.hasAttribute('disabled')
  );

export type MessageBoxButton = {
  label: string;
  onClick?: () => void;
  default?: boolean;
  disabled?: boolean;
};

export type MessageBoxProps = {
  title: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  buttons: MessageBoxButton[];
  onCancel?: () => void;
  placement?: 'page' | 'window';
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const MessageBox = forwardRef<HTMLDivElement, MessageBoxProps>(
  (
    {
      title,
      children,
      icon,
      buttons,
      onCancel,
      placement = 'page',
      role = 'alertdialog',
      tabIndex = -1,
      as: Component = 'div',
      className,
      onKeyDown,
      onMouseDown,
      ...otherProps
    },
    ref
  ) => {
    const id = useId();
    const titleId = `${id}-title`;
    const bodyId = `${id}-body`;

    const rootRef = useRef<HTMLDivElement>(null);
    const handleRef = useForkRef(ref, rootRef);
    const buttonsRef = useRef<Array<HTMLButtonElement | null>>([]);

    const resolvedDefault = useMemo(() => {
      const index = buttons.findIndex(button => button.default === true);
      return index >= 0 ? index : 0;
    }, [buttons]);

    const resolvedDefaultRef = useRef(resolvedDefault);
    resolvedDefaultRef.current = resolvedDefault;

    /*
     * The page placement traps focus inside the overlay: focus landing anywhere
     * outside the root is brought back to it. Declared before the focus restore
     * effect so its cleanup removes the listener before focus is handed back.
     */
    useLayoutEffect(() => {
      if (placement !== 'page') return;

      const handleFocusIn = (event: FocusEvent) => {
        const root = rootRef.current;
        if (root === null) return;
        const target = event.target as Node | null;
        if (target !== null && root.contains(target)) return;
        root.focus();
      };

      document.addEventListener('focusin', handleFocusIn);
      return () => document.removeEventListener('focusin', handleFocusIn);
    }, [placement]);

    useLayoutEffect(() => {
      const previouslyFocused =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      const root = rootRef.current;
      const defaultButton = buttonsRef.current[resolvedDefaultRef.current];
      const target =
        defaultButton && !defaultButton.disabled
          ? defaultButton
          : (buttonsRef.current.find(
              button => button !== null && !button.disabled
            ) ?? root);

      target?.focus();

      return () => {
        if (
          previouslyFocused !== null &&
          previouslyFocused.isConnected &&
          previouslyFocused !== document.body
        ) {
          previouslyFocused.focus();
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;

      const root = rootRef.current;
      if (root === null) return;

      const { key } = event;

      if (key === KEYBOARD_KEY_CODES.ESC) {
        if (onCancel === undefined) return;
        event.preventDefault();
        event.stopPropagation();
        onCancel();
        return;
      }

      if (key !== 'Tab') return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      const focusables = getFocusable(root);
      if (focusables.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }

      const active =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      const currentIndex =
        active === null ? -1 : focusables.indexOf(active);
      const nextIndex =
        currentIndex === -1
          ? event.shiftKey
            ? focusables.length - 1
            : 0
          : (currentIndex + (event.shiftKey ? -1 : 1) + focusables.length) %
            focusables.length;

      event.preventDefault();
      focusables[nextIndex].focus();
    };

    const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
      onMouseDown?.(event);
      if (event.target === event.currentTarget) {
        event.preventDefault();
      }
    };

    return (
      <Component
        ref={handleRef}
        role={role}
        tabIndex={tabIndex}
        {...otherProps}
        className={cn(messageBoxVariants({ placement }), className)}
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        aria-modal={placement === 'page' ? true : undefined}
        onKeyDown={handleKeyDown}
        onMouseDown={handleMouseDown}
      >
        <Window className='m-auto w-[360px] max-w-full'>
          <WindowHeader id={titleId}>
            <span
              title={title}
              className='block min-w-0 overflow-hidden text-ellipsis whitespace-nowrap select-none'
            >
              {title}
            </span>
          </WindowHeader>
          <div className='flex items-center gap-[12px] px-[12px] py-[16px] leading-[1.4]'>
            {icon != null && (
              <span className='flex-none [&>img]:block [&>img]:h-[32px] [&>img]:w-[32px]'>
                {icon}
              </span>
            )}
            <div
              id={bodyId}
              className='min-w-0 [overflow-wrap:anywhere] [&_p]:m-0 [&_p:not(:last-child)]:mb-[8px]'
            >
              {children}
            </div>
          </div>
          <div className='flex flex-wrap justify-center gap-[8px] px-[12px] pb-[12px]'>
            {buttons.map((button, index) => (
              <Button
                key={`${button.label}-${index}`}
                ref={element => {
                  buttonsRef.current[index] = element;
                }}
                primary={index === resolvedDefault}
                disabled={button.disabled}
                onClick={button.onClick}
                className='min-w-[75px] max-w-full [overflow-wrap:anywhere] h-auto'
              >
                {button.label}
              </Button>
            ))}
          </div>
        </Window>
      </Component>
    );
  }
);

MessageBox.displayName = 'MessageBox';

export { MessageBox };
