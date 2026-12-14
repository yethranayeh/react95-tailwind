// Ported from the inherited CSS-in-JS era suite: plain `render`, no
// ThemeProvider and no style rules. Assertions about the reference's emitted
// CSS became DOM, class and behaviour ones, and the cases the port adds are
// covered here: trigger selection, aria-describedby wiring, Escape, timer
// cleanup on unmount and positioning.
//
// Two jsdom bridges live below: React listens for focusin/focusout and
// mouseover/mouseout rather than focus/blur/mouseenter/mouseleave, so events
// are dispatched through the bubbling native events React subscribes to, and
// the positioning engine is mocked because jsdom has no layout.

import { act, fireEvent, render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Tooltip } from './Tooltip';

const mocks = vi.hoisted(() => {
  const cleanup = vi.fn();
  const position = vi.fn(() => cleanup);

  return { cleanup, position };
});

vi.mock('@ui-sdk/core', () => ({ position: mocks.position }));

const tipText = 'I am the tooltip';

type TooltipRenderProps = Partial<
  Omit<React.ComponentPropsWithRef<typeof Tooltip>, 'children' | 'text'>
>;

const renderTooltip = (
  props: TooltipRenderProps = {},
  children: React.ReactNode = <div>Kid</div>
) =>
  render(
    <Tooltip text={tipText} {...props}>
      {children}
    </Tooltip>
  );

/* React maps these bubbling native events to onFocus/onBlur/onMouseEnter/onMouseLeave. */
const focusIn = (element: HTMLElement) => fireEvent.focusIn(element);
const focusOut = (element: HTMLElement) => fireEvent.focusOut(element);
const mouseEnter = (element: HTMLElement) => fireEvent.mouseOver(element);
const mouseLeave = (element: HTMLElement) => fireEvent.mouseOut(element);

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

describe('<Tooltip />', () => {
  beforeEach(() => {
    mocks.position.mockClear();
    mocks.cleanup.mockClear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('render', () => {
    it('renders the wrapper as a div', () => {
      const { getByTestId } = renderTooltip();
      const wrapper = getByTestId('tooltip-wrapper');

      expect(wrapper).toBeInTheDocument();
      expect(wrapper.tagName).toBe('DIV');
    });

    it('renders the tip as a span with the text', () => {
      const { getByTestId } = renderTooltip();
      const tip = getByTestId('tooltip');

      expect(tip).toBeInTheDocument();
      expect(tip.tagName).toBe('SPAN');
      expect(tip).toHaveTextContent(tipText);
    });

    it('renders children after the tip', () => {
      const { getByTestId, getByText } = renderTooltip();
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');
      const kid = getByText('Kid');

      expect(kid.tagName).toBe('DIV');
      expect(wrapper.firstElementChild).toBe(tip);
      expect(wrapper.lastElementChild).toBe(kid);
      expect(
        tip.compareDocumentPosition(kid) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });

    it('applies className and style to the tip', () => {
      const { getByTestId } = renderTooltip({
        className: 'my-tip',
        style: { color: 'red' }
      });
      const tip = getByTestId('tooltip');

      expect(tip).toHaveClass('my-tip');
      expect(tip.style.color).toBe('red');
    });

    it('forwards the ref to the tip element', () => {
      const ref = createRef<HTMLSpanElement>();
      const { getByTestId } = renderTooltip({ ref });

      expect(ref.current).toBe(getByTestId('tooltip'));
    });

    it('sets displayName', () => {
      expect(Tooltip.displayName).toBe('Tooltip');
    });
  });

  describe('semantics', () => {
    it('gives the tip role tooltip and an id', () => {
      const { getByTestId } = renderTooltip();
      const tip = getByTestId('tooltip');

      expect(tip).toHaveAttribute('role', 'tooltip');
      expect(tip.getAttribute('id')).toBeTruthy();
    });

    it('lets a consumer role and id win', () => {
      const { getByTestId } = renderTooltip({ id: 'custom-tip', role: 'status' });
      const tip = getByTestId('tooltip');

      expect(tip).toHaveAttribute('id', 'custom-tip');
      expect(tip).toHaveAttribute('role', 'status');
    });
  });

  describe('plain content trigger', () => {
    it('makes the wrapper the tab stop described by the tip', () => {
      const { getByTestId } = renderTooltip();
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');

      expect(wrapper).toHaveAttribute('tabindex', '0');
      expect(wrapper).toHaveAttribute(
        'aria-describedby',
        tip.getAttribute('id')
      );
    });

    it('removes the tab stop and focus listeners with disableFocusListener', () => {
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      const { getByTestId } = renderTooltip({
        disableFocusListener: true,
        onFocus,
        onBlur
      });
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');

      expect(wrapper).not.toHaveAttribute('tabindex');

      focusIn(wrapper);
      focusOut(wrapper);
      advance(1000);

      expect(onFocus).not.toHaveBeenCalled();
      expect(onBlur).not.toHaveBeenCalled();
      expect(tip).toHaveClass('hidden');
    });
  });

  describe('focusable child trigger', () => {
    it('moves tabindex and aria-describedby from the wrapper to the child', () => {
      const { getByTestId, getByRole } = renderTooltip(
        {},
        <button>Hover me</button>
      );
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');
      const button = getByRole('button');

      expect(wrapper).not.toHaveAttribute('tabindex');
      expect(wrapper).not.toHaveAttribute('aria-describedby');
      expect(button).toHaveAttribute(
        'aria-describedby',
        tip.getAttribute('id')
      );
    });

    it('appends the tip id to an existing aria-describedby and restores it on unmount', () => {
      const { getByTestId, getByRole, unmount } = renderTooltip(
        {},
        <button aria-describedby='existing'>Hover me</button>
      );
      const tipId = getByTestId('tooltip').getAttribute('id');
      const button = getByRole('button');

      expect(button).toHaveAttribute('aria-describedby', `existing ${tipId}`);

      unmount();

      expect(button).toHaveAttribute('aria-describedby', 'existing');
    });

    it('opens when focus lands on the child, because focus bubbles to the wrapper', () => {
      const onFocus = vi.fn();
      const { getByTestId, getByRole } = renderTooltip(
        { enterDelay: 0, onFocus },
        <button>Hover me</button>
      );
      const tip = getByTestId('tooltip');

      focusIn(getByRole('button'));
      expect(onFocus).toHaveBeenCalledTimes(1);

      advance(0);

      expect(tip).toHaveClass('block');
    });
  });

  describe('transition delays', () => {
    it('waits the default enterDelay of 1000ms before showing the tip', () => {
      const { getByTestId } = renderTooltip();
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');

      expect(tip).toHaveClass('hidden');

      mouseEnter(wrapper);
      advance(999);
      expect(tip).toHaveClass('hidden');
      expect(tip).not.toHaveClass('block');

      advance(1);
      expect(tip).toHaveClass('block');
      expect(tip).not.toHaveClass('hidden');
    });

    it('respects a custom enterDelay', () => {
      const { getByTestId } = renderTooltip({ enterDelay: 250 });
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');

      mouseEnter(wrapper);
      advance(249);
      expect(tip).toHaveClass('hidden');

      advance(1);
      expect(tip).toHaveClass('block');
    });

    it('delays hiding the tip by leaveDelay', () => {
      const { getByTestId } = renderTooltip({
        enterDelay: 0,
        leaveDelay: 300
      });
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');

      mouseEnter(wrapper);
      advance(0);
      expect(tip).toHaveClass('block');

      mouseLeave(wrapper);
      advance(299);
      expect(tip).toHaveClass('block');

      advance(1);
      expect(tip).toHaveClass('hidden');
    });

    it('fires onFocus synchronously and onOpen after the delay, with the event', () => {
      const onFocus = vi.fn();
      const onOpen = vi.fn();
      const { getByTestId } = renderTooltip({
        enterDelay: 400,
        onFocus,
        onOpen
      });
      const wrapper = getByTestId('tooltip-wrapper');

      focusIn(wrapper);

      expect(onFocus).toHaveBeenCalledTimes(1);
      expect(onFocus.mock.calls[0][0]).toMatchObject({ type: 'focus' });
      expect(onOpen).not.toHaveBeenCalled();

      advance(399);
      expect(onOpen).not.toHaveBeenCalled();

      advance(1);
      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(onOpen.mock.calls[0][0]).toBe(onFocus.mock.calls[0][0]);
    });

    it('fires onBlur synchronously and onClose after the delay, with the event', () => {
      const onBlur = vi.fn();
      const onClose = vi.fn();
      const { getByTestId } = renderTooltip({
        enterDelay: 0,
        leaveDelay: 400,
        onBlur,
        onClose
      });
      const wrapper = getByTestId('tooltip-wrapper');

      focusIn(wrapper);
      advance(0);
      focusOut(wrapper);

      expect(onBlur).toHaveBeenCalledTimes(1);
      expect(onBlur.mock.calls[0][0]).toMatchObject({ type: 'blur' });
      expect(onClose).not.toHaveBeenCalled();

      advance(399);
      expect(onClose).not.toHaveBeenCalled();

      advance(1);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose.mock.calls[0][0]).toBe(onBlur.mock.calls[0][0]);
    });

    it('fires onMouseEnter synchronously and onOpen after the delay, with the event', () => {
      const onMouseEnter = vi.fn();
      const onOpen = vi.fn();
      const { getByTestId } = renderTooltip({
        enterDelay: 400,
        onMouseEnter,
        onOpen
      });
      const wrapper = getByTestId('tooltip-wrapper');

      mouseEnter(wrapper);

      expect(onMouseEnter).toHaveBeenCalledTimes(1);
      expect(onMouseEnter.mock.calls[0][0]).toMatchObject({
        type: 'mouseenter'
      });
      expect(onOpen).not.toHaveBeenCalled();

      advance(399);
      expect(onOpen).not.toHaveBeenCalled();

      advance(1);
      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(onOpen.mock.calls[0][0]).toBe(onMouseEnter.mock.calls[0][0]);
    });

    it('fires onMouseLeave synchronously and onClose after the delay, with the event', () => {
      const onMouseLeave = vi.fn();
      const onClose = vi.fn();
      const { getByTestId } = renderTooltip({
        enterDelay: 0,
        leaveDelay: 400,
        onMouseLeave,
        onClose
      });
      const wrapper = getByTestId('tooltip-wrapper');

      mouseEnter(wrapper);
      advance(0);
      mouseLeave(wrapper);

      expect(onMouseLeave).toHaveBeenCalledTimes(1);
      expect(onMouseLeave.mock.calls[0][0]).toMatchObject({
        type: 'mouseleave'
      });
      expect(onClose).not.toHaveBeenCalled();

      advance(399);
      expect(onClose).not.toHaveBeenCalled();

      advance(1);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose.mock.calls[0][0]).toBe(onMouseLeave.mock.calls[0][0]);
    });
  });

  describe('listener options', () => {
    it('disableFocusListener cuts only the focus pair', () => {
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      const onMouseEnter = vi.fn();
      const onMouseLeave = vi.fn();
      const { getByTestId } = renderTooltip({
        disableFocusListener: true,
        onFocus,
        onBlur,
        onMouseEnter,
        onMouseLeave
      });
      const wrapper = getByTestId('tooltip-wrapper');

      focusIn(wrapper);
      focusOut(wrapper);
      mouseEnter(wrapper);
      mouseLeave(wrapper);

      expect(onFocus).not.toHaveBeenCalled();
      expect(onBlur).not.toHaveBeenCalled();
      expect(onMouseEnter).toHaveBeenCalledTimes(1);
      expect(onMouseLeave).toHaveBeenCalledTimes(1);
    });

    it('disableMouseListener cuts only the mouse pair', () => {
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      const onMouseEnter = vi.fn();
      const onMouseLeave = vi.fn();
      const { getByTestId } = renderTooltip({
        disableMouseListener: true,
        onFocus,
        onBlur,
        onMouseEnter,
        onMouseLeave
      });
      const wrapper = getByTestId('tooltip-wrapper');

      focusIn(wrapper);
      focusOut(wrapper);
      mouseEnter(wrapper);
      mouseLeave(wrapper);

      expect(onMouseEnter).not.toHaveBeenCalled();
      expect(onMouseLeave).not.toHaveBeenCalled();
      expect(onFocus).toHaveBeenCalledTimes(1);
      expect(onBlur).toHaveBeenCalledTimes(1);
    });
  });

  describe('Escape', () => {
    it('cancels a pending open so the tip never shows and onOpen is not called', () => {
      const onOpen = vi.fn();
      const { getByTestId } = renderTooltip({ enterDelay: 1000, onOpen });
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');

      mouseEnter(wrapper);
      advance(500);
      fireEvent.keyDown(wrapper, { key: 'Escape' });
      advance(2000);

      expect(tip).toHaveClass('hidden');
      expect(onOpen).not.toHaveBeenCalled();
    });

    it('hides a shown tip immediately and never calls onClose', () => {
      const onClose = vi.fn();
      const { getByTestId } = renderTooltip({
        enterDelay: 0,
        leaveDelay: 500,
        onClose
      });
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');

      mouseEnter(wrapper);
      advance(0);
      expect(tip).toHaveClass('block');

      fireEvent.keyDown(wrapper, { key: 'Escape' });
      expect(tip).toHaveClass('hidden');

      advance(1000);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('ignores keys other than Escape', () => {
      const { getByTestId } = renderTooltip({ enterDelay: 0 });
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');

      mouseEnter(wrapper);
      advance(0);
      fireEvent.keyDown(wrapper, { key: 'Enter' });

      expect(tip).toHaveClass('block');
    });
  });

  describe('unmount', () => {
    it('clears a pending open timer so advancing afterwards updates nothing', () => {
      const onOpen = vi.fn();
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { getByTestId, unmount } = renderTooltip({
        enterDelay: 1000,
        onOpen
      });
      const wrapper = getByTestId('tooltip-wrapper');

      mouseEnter(wrapper);
      unmount();
      advance(2000);

      expect(onOpen).not.toHaveBeenCalled();
      expect(errorSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });
  });

  describe('positioning', () => {
    it('does not ask the engine to place the tip while it is hidden', () => {
      renderTooltip({ enterDelay: 0 });

      expect(mocks.position).not.toHaveBeenCalled();
    });

    it.each(['top', 'bottom', 'left', 'right'] as const)(
      'places the tip on the %s side, centered, with a 4px offset',
      position => {
        const { getByTestId } = renderTooltip({ enterDelay: 0, position });
        const wrapper = getByTestId('tooltip-wrapper');
        const tip = getByTestId('tooltip');

        mouseEnter(wrapper);
        advance(0);

        expect(mocks.position).toHaveBeenCalledTimes(1);
        expect(mocks.position).toHaveBeenCalledWith(wrapper, tip, {
          align: 'center',
          side: position,
          sideOffset: 4
        });
      }
    );

    it('runs the cleanup on close and again on unmount', () => {
      const { getByTestId, unmount } = renderTooltip({
        enterDelay: 0,
        leaveDelay: 0
      });
      const wrapper = getByTestId('tooltip-wrapper');

      mouseEnter(wrapper);
      advance(0);
      expect(mocks.cleanup).not.toHaveBeenCalled();

      mouseLeave(wrapper);
      advance(0);
      expect(mocks.cleanup).toHaveBeenCalledTimes(1);

      mouseEnter(wrapper);
      advance(0);
      expect(mocks.position).toHaveBeenCalledTimes(2);
      expect(mocks.cleanup).toHaveBeenCalledTimes(1);

      unmount();
      expect(mocks.cleanup).toHaveBeenCalledTimes(2);
    });

    it('re-positions when the position prop changes while open', () => {
      const { getByTestId, rerender } = renderTooltip({
        enterDelay: 0,
        position: 'top'
      });
      const wrapper = getByTestId('tooltip-wrapper');
      const tip = getByTestId('tooltip');

      mouseEnter(wrapper);
      advance(0);
      expect(mocks.position).toHaveBeenCalledTimes(1);
      expect(mocks.cleanup).not.toHaveBeenCalled();

      rerender(
        <Tooltip text={tipText} enterDelay={0} position='bottom'>
          <div>Kid</div>
        </Tooltip>
      );

      expect(mocks.cleanup).toHaveBeenCalledTimes(1);
      expect(mocks.position).toHaveBeenCalledTimes(2);
      expect(mocks.position).toHaveBeenLastCalledWith(wrapper, tip, {
        align: 'center',
        side: 'bottom',
        sideOffset: 4
      });
    });
  });
});
