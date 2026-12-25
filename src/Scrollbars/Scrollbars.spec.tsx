import { act, fireEvent, render, waitFor } from '@testing-library/react';
import React, { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import { Scrollbars } from './Scrollbars';

const BAR_SIZE = 26;
const ARROW_STEP = 40;
const WHEEL_LINE_DELTA = 40;

type Geometry = {
  clientWidth: number;
  clientHeight: number;
  scrollWidth: number;
  scrollHeight: number;
  scrollTop: number;
  scrollLeft: number;
};

type Mode = 'native' | 'css' | 'drawn';

const originalMatchMedia = window.matchMedia;
const originalSupports = CSS.supports;

const targets: HTMLElement[] = [];

const stubMatchMedia = (fine: boolean) => {
  window.matchMedia = vi.fn(
    (query: string) =>
      ({
        matches: fine && query.includes('(pointer: fine)'),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false
      }) as unknown as MediaQueryList
  ) as unknown as typeof window.matchMedia;
};

const stubSupports = (supported: boolean) => {
  CSS.supports = vi.fn(() => supported) as unknown as typeof CSS.supports;
};

const setMode = (mode: Mode) => {
  if (mode === 'native') {
    stubMatchMedia(false);
    stubSupports(false);
  } else if (mode === 'css') {
    stubMatchMedia(true);
    stubSupports(false);
  } else {
    stubMatchMedia(true);
    stubSupports(true);
  }
};

const makeTarget = (
  geometry: Partial<Geometry> = {},
  tagName: 'div' | 'textarea' = 'div'
) => {
  const state: Geometry = {
    clientWidth: 200,
    clientHeight: 200,
    scrollWidth: 200,
    scrollHeight: 200,
    scrollTop: 0,
    scrollLeft: 0,
    ...geometry
  };
  const el = document.createElement(tagName);
  document.body.appendChild(el);
  targets.push(el);

  for (const key of [
    'clientWidth',
    'clientHeight',
    'scrollWidth',
    'scrollHeight'
  ] as const) {
    Object.defineProperty(el, key, {
      configurable: true,
      get: () => state[key]
    });
  }
  for (const key of ['scrollTop', 'scrollLeft'] as const) {
    Object.defineProperty(el, key, {
      configurable: true,
      get: () => state[key],
      set: (value: number) => {
        state[key] = value;
      }
    });
  }

  const scrollTo = vi.fn((options: ScrollToOptions) => {
    if (typeof options.left === 'number') state.scrollLeft = options.left;
    if (typeof options.top === 'number') state.scrollTop = options.top;
  });
  Object.defineProperty(el, 'scrollTo', {
    configurable: true,
    writable: true,
    value: scrollTo
  });

  return { el, geometry: state, scrollTo };
};

const targetRef = (el: HTMLElement): React.RefObject<HTMLElement | null> => ({
  current: el
});

type ExtraProps = Omit<
  Partial<React.ComponentProps<typeof Scrollbars>>,
  'target'
>;

const renderDrawn = (
  geometry: Partial<Geometry> = {},
  props: ExtraProps = {}
) => {
  setMode('drawn');
  const target = makeTarget(geometry);
  const utils = render(
    <Scrollbars target={targetRef(target.el)} {...props} />
  );
  const root = utils.container.firstElementChild as HTMLElement;
  return { ...target, ...utils, root };
};

const q = <T extends Element>(root: ParentNode, selector: string): T => {
  const found = root.querySelector<T>(selector);
  if (found === null) throw new Error(`missing ${selector}`);
  return found;
};

const verticalParts = (root: HTMLElement) => {
  const start = q<HTMLElement>(root, '.w95-scrollbar-button-v-start');
  const bar = start.parentElement as HTMLElement;
  const track = q<HTMLElement>(bar, '.w95-scrollbar-track');
  const thumb = q<HTMLElement>(bar, '.w95-scrollbar-thumb');
  const end = q<HTMLElement>(bar, '.w95-scrollbar-button-v-end');
  return { bar, start, track, thumb, end };
};

const horizontalParts = (root: HTMLElement) => {
  const start = q<HTMLElement>(root, '.w95-scrollbar-button-h-start');
  const bar = start.parentElement as HTMLElement;
  const track = q<HTMLElement>(bar, '.w95-scrollbar-track');
  const thumb = q<HTMLElement>(bar, '.w95-scrollbar-thumb');
  const end = q<HTMLElement>(bar, '.w95-scrollbar-button-h-end');
  return { bar, start, track, thumb, end };
};

const mockRect = (el: Element, rect: Partial<DOMRect>) => {
  vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
    toJSON: () => ({}),
    ...rect
  } as DOMRect);
};

const dispatchWheel = (target: EventTarget, init: WheelEventInit) => {
  const event = new WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    ...init
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
};

describe('<Scrollbars />', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.matchMedia = originalMatchMedia;
    CSS.supports = originalSupports;
    for (const el of targets.splice(0)) el.remove();
  });

  describe('mode detection', () => {
    it('renders nothing and leaves classes alone while pending on the server', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const target = createRef<HTMLDivElement>();

      const markup = renderToString(<Scrollbars target={target} />);

      expect(markup).toBe('');
      expect(error).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
    });

    it('removes the custom-scrollbar classes and renders nothing for a coarse pointer (native)', () => {
      setMode('native');
      const { el } = makeTarget();
      el.classList.add('custom-scrollbar', 'custom-scrollbar-flat');

      const { container, unmount } = render(
        <Scrollbars target={targetRef(el)} />
      );

      expect(window.matchMedia).toHaveBeenCalledWith('(pointer: fine)');
      expect(container).toBeEmptyDOMElement();
      expect(el).not.toHaveClass('custom-scrollbar');
      expect(el).not.toHaveClass('custom-scrollbar-flat');

      unmount();
      expect(el).toHaveClass('custom-scrollbar');
      expect(el).toHaveClass('custom-scrollbar-flat');
    });

    it('adds custom-scrollbar classes and renders nothing in css mode', () => {
      setMode('css');
      const target = makeTarget();

      const { container, unmount } = render(
        <Scrollbars target={targetRef(target.el)} />
      );

      expect(CSS.supports).toHaveBeenCalledWith('-moz-appearance', 'none');
      expect(container).toBeEmptyDOMElement();
      expect(target.el).toHaveClass('custom-scrollbar');
      expect(target.el).not.toHaveClass('custom-scrollbar-flat');
      expect(target.el).not.toHaveClass('w95-scrollbar-hidden');

      unmount();
      expect(target.el).not.toHaveClass('custom-scrollbar');
      expect(target.el).not.toHaveClass('custom-scrollbar-flat');
    });

    it('adds custom-scrollbar-flat for the flat variant in css mode', () => {
      setMode('css');
      const target = makeTarget();

      const { unmount } = render(
        <Scrollbars target={targetRef(target.el)} variant='flat' />
      );

      expect(target.el).toHaveClass('custom-scrollbar');
      expect(target.el).toHaveClass('custom-scrollbar-flat');

      unmount();
      expect(target.el).not.toHaveClass('custom-scrollbar');
      expect(target.el).not.toHaveClass('custom-scrollbar-flat');
    });

    it('restores pre-existing custom-scrollbar classes on unmount in css mode', () => {
      setMode('css');
      const target = makeTarget();
      target.el.classList.add('custom-scrollbar');

      const { unmount } = render(
        <Scrollbars target={targetRef(target.el)} variant='flat' />
      );

      expect(target.el).toHaveClass('custom-scrollbar');
      expect(target.el).toHaveClass('custom-scrollbar-flat');

      unmount();
      expect(target.el).toHaveClass('custom-scrollbar');
      expect(target.el).not.toHaveClass('custom-scrollbar-flat');
    });

    it('adds w95-scrollbar-hidden and renders the overlay in drawn mode', () => {
      setMode('drawn');
      const target = makeTarget();
      target.el.classList.add('custom-scrollbar');

      const { container, unmount } = render(
        <Scrollbars target={targetRef(target.el)} />
      );

      expect(target.el).toHaveClass('w95-scrollbar-hidden');
      expect(target.el).toHaveClass('custom-scrollbar');
      expect(container.firstElementChild).not.toBeNull();

      unmount();
      expect(target.el).not.toHaveClass('w95-scrollbar-hidden');
      expect(target.el).toHaveClass('custom-scrollbar');
    });
  });

  describe('drawn rendering', () => {
    it('renders only a vertical bar for vertical overflow and hides the overlay from assistive tech', () => {
      const { root } = renderDrawn({
        clientWidth: 200,
        scrollWidth: 200,
        clientHeight: 100,
        scrollHeight: 300
      });
      const v = verticalParts(root);

      expect(root).toHaveAttribute('aria-hidden', 'true');
      expect(root).not.toHaveAttribute('tabindex');
      expect(root).toHaveClass(
        'pointer-events-none',
        'absolute',
        'inset-0',
        'z-10',
        'select-none'
      );
      expect(v.bar).toHaveClass('w-[26px]', 'flex-col', 'bottom-0', 'right-0');
      expect(v.start).toHaveClass('w95-scrollbar-button-v-start');
      expect(v.end).toHaveClass('w95-scrollbar-button-v-end');
      expect(v.track).toHaveClass('w95-scrollbar-track');
      expect(v.thumb).toHaveClass('w95-scrollbar-thumb');

      expect(root.querySelector('.w95-scrollbar-button-h-start')).toBeNull();
      expect(root.querySelector('.w95-scrollbar-corner')).toBeNull();
      expect(root.querySelectorAll('.w95-scrollbar-track')).toHaveLength(1);
      expect(
        root.querySelectorAll(
          '[tabindex], [role], a, button, input, select, textarea'
        )
      ).toHaveLength(0);
      expect(
        Array.from(root.querySelectorAll('*')).every(
          el => (el as HTMLElement).tabIndex < 0
        )
      ).toBe(true);
    });

    it('renders only a horizontal bar for horizontal overflow', () => {
      const { root } = renderDrawn({
        clientWidth: 100,
        scrollWidth: 300,
        clientHeight: 200,
        scrollHeight: 200
      });
      const h = horizontalParts(root);

      expect(h.bar).toHaveClass(
        'h-[26px]',
        'flex-row',
        'left-0',
        'right-0',
        'bottom-0'
      );
      expect(h.start).toHaveClass('w95-scrollbar-button-h-start');
      expect(h.end).toHaveClass('w95-scrollbar-button-h-end');
      expect(h.track).toHaveClass('w95-scrollbar-track');
      expect(h.thumb).toHaveClass('w95-scrollbar-thumb');

      expect(root.querySelector('.w95-scrollbar-button-v-start')).toBeNull();
      expect(root.querySelector('.w95-scrollbar-corner')).toBeNull();
      expect(root.querySelectorAll('.w95-scrollbar-track')).toHaveLength(1);
    });

    it('renders both bars and a corner when both axes overflow', () => {
      const { root } = renderDrawn({
        clientWidth: 100,
        scrollWidth: 300,
        clientHeight: 100,
        scrollHeight: 300
      });
      const v = verticalParts(root);
      const h = horizontalParts(root);
      const corner = q<HTMLElement>(root, '.w95-scrollbar-corner');

      expect(root.querySelectorAll('.w95-scrollbar-track')).toHaveLength(2);
      expect(v.bar).toHaveClass('bottom-[26px]', 'right-0');
      expect(h.bar).toHaveClass('left-0', 'right-[26px]', 'flex-row');
      expect(corner).toHaveClass(
        'bottom-0',
        'right-0',
        'h-[26px]',
        'w-[26px]',
        'pointer-events-auto'
      );
    });

    it('adds w95-scrollbar-flat only for the flat variant', () => {
      const flat = renderDrawn(
        { clientHeight: 100, scrollHeight: 300 },
        { variant: 'flat' }
      );
      expect(flat.root).toHaveClass('w95-scrollbar-flat');

      const normal = renderDrawn({ clientHeight: 100, scrollHeight: 300 });
      expect(normal.root).not.toHaveClass('w95-scrollbar-flat');
    });

    it('forwards ref, merges className last, applies style and other props, and supports `as`', () => {
      setMode('drawn');
      const target = makeTarget({ clientHeight: 100, scrollHeight: 300 });
      const ref = createRef<HTMLDivElement>();

      const { container } = render(
        <Scrollbars
          as='section'
          ref={ref}
          target={targetRef(target.el)}
          className='custom-class z-20'
          style={{ top: 4 }}
          data-testid='sb'
        />
      );
      const root = container.firstElementChild as HTMLElement;

      expect(root.tagName).toBe('SECTION');
      expect(root).toBe(ref.current);
      expect(root).toHaveClass('custom-class');
      expect(root).toHaveClass('z-20');
      expect(root).not.toHaveClass('z-10');
      expect(root).toHaveStyle({ top: '4px' });
      expect(root).toHaveAttribute('data-testid', 'sb');
      expect(root).toHaveAttribute('aria-hidden', 'true');
      expect(Scrollbars.displayName).toBe('Scrollbars');
    });
  });

  describe('space reservation', () => {
    it('reserves 26px on the inline end for vertical overflow and restores padding on unmount', () => {
      setMode('drawn');
      const target = makeTarget({ clientHeight: 100, scrollHeight: 300 });
      target.el.style.paddingTop = '4px';
      target.el.style.paddingRight = '4px';
      target.el.style.paddingBottom = '8px';
      target.el.style.paddingLeft = '12px';

      const { unmount } = render(
        <Scrollbars target={targetRef(target.el)} />
      );

      expect(target.el.style.paddingRight).toBe(`${4 + BAR_SIZE}px`);
      expect(target.el.style.paddingBottom).toBe('8px');
      expect(target.el.style.paddingLeft).toBe('12px');
      expect(target.el.style.paddingTop).toBe('4px');

      unmount();
      expect(target.el.style.paddingRight).toBe('4px');
      expect(target.el.style.paddingBottom).toBe('8px');
      expect(target.el.style.paddingLeft).toBe('12px');
      expect(target.el.style.paddingTop).toBe('4px');
    });

    it('reserves paddingBottom for horizontal overflow and leaves other sides alone', () => {
      setMode('drawn');
      const target = makeTarget({ clientWidth: 100, scrollWidth: 300 });
      target.el.style.paddingRight = '4px';
      target.el.style.paddingBottom = '8px';

      const { unmount } = render(
        <Scrollbars target={targetRef(target.el)} />
      );

      expect(target.el.style.paddingBottom).toBe(`${8 + BAR_SIZE}px`);
      expect(target.el.style.paddingRight).toBe('4px');

      unmount();
      expect(target.el.style.paddingBottom).toBe('8px');
      expect(target.el.style.paddingRight).toBe('4px');
    });

    it('reserves paddingLeft in RTL vertical overflow', () => {
      setMode('drawn');
      const target = makeTarget({ clientHeight: 100, scrollHeight: 300 });
      target.el.style.direction = 'rtl';
      target.el.style.paddingLeft = '12px';
      target.el.style.paddingRight = '4px';
      target.el.style.paddingBottom = '8px';

      const { unmount } = render(
        <Scrollbars target={targetRef(target.el)} />
      );

      expect(target.el.style.paddingLeft).toBe(`${12 + BAR_SIZE}px`);
      expect(target.el.style.paddingRight).toBe('4px');
      expect(target.el.style.paddingBottom).toBe('8px');

      unmount();
      expect(target.el.style.paddingLeft).toBe('12px');
      expect(target.el.style.paddingRight).toBe('4px');
      expect(target.el.style.paddingBottom).toBe('8px');
    });

    it('restores padding and removes bars when overflow disappears after input', async () => {
      setMode('drawn');
      const target = makeTarget({ clientHeight: 200, scrollHeight: 400 });
      target.el.style.paddingRight = '4px';

      const { container } = render(
        <Scrollbars target={targetRef(target.el)} />
      );

      expect(
        container.querySelector('.w95-scrollbar-button-v-start')
      ).not.toBeNull();
      expect(target.el.style.paddingRight).toBe(`${4 + BAR_SIZE}px`);

      target.geometry.scrollHeight = 150;
      fireEvent.input(target.el);

      await waitFor(() => {
        expect(container.querySelector('.w95-scrollbar-button-v-start')).toBeNull();
      });
      expect(target.el.style.paddingRight).toBe('4px');
    });

    it('pins an auto-height target to its previous height when paddingBottom would grow it', () => {
      setMode('drawn');
      const target = makeTarget({ clientWidth: 100, scrollWidth: 300 });
      Object.defineProperty(target.el, 'offsetWidth', {
        configurable: true,
        get: () => 200
      });
      Object.defineProperty(target.el, 'offsetHeight', {
        configurable: true,
        get: () => {
          const height = parseFloat(target.el.style.height);
          if (Number.isFinite(height)) return height;
          return 100 + (parseFloat(target.el.style.paddingBottom) || 0);
        }
      });

      const { unmount } = render(
        <Scrollbars target={targetRef(target.el)} />
      );

      expect(target.el.style.paddingBottom).toBe(`${BAR_SIZE}px`);
      expect(target.el.style.height).toBe('100px');

      unmount();
      expect(target.el.style.height).toBe('');
    });
  });

  describe('thumb drag', () => {
    it('drags the vertical thumb proportionally and clamps to the max scroll', () => {
      const { root, geometry, scrollTo } = renderDrawn({
        clientHeight: 200,
        scrollHeight: 400
      });
      const { thumb } = verticalParts(root);
      // trackLen = 200 - 2*26 = 148; len = round(148 * 200 / 400) = 74; travel = 74
      expect(thumb.style.height).toBe('74px');
      expect(thumb.style.top).toBe('0px');

      fireEvent.mouseDown(thumb, { clientY: 0 });
      fireEvent.mouseMove(window, { clientY: 37 });
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 100,
        behavior: 'instant'
      });
      expect(geometry.scrollTop).toBe(100);

      fireEvent.mouseMove(window, { clientY: 200 });
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 200,
        behavior: 'instant'
      });

      const calls = scrollTo.mock.calls.length;
      fireEvent.mouseUp(window);
      fireEvent.mouseMove(window, { clientY: 10 });
      expect(scrollTo).toHaveBeenCalledTimes(calls);
    });

    it('drags the horizontal thumb in LTR', () => {
      const { root, geometry, scrollTo } = renderDrawn({
        clientWidth: 300,
        scrollWidth: 600
      });
      const { thumb } = horizontalParts(root);
      // trackLen = 300 - 2*26 = 248; len = round(248 * 300 / 600) = 124; travel = 124
      expect(thumb.style.width).toBe('124px');
      expect(thumb.style.left).toBe('0px');

      fireEvent.mouseDown(thumb, { clientX: 0 });
      fireEvent.mouseMove(window, { clientX: 62 });
      expect(scrollTo).toHaveBeenLastCalledWith({
        left: 150,
        behavior: 'instant'
      });
      expect(geometry.scrollLeft).toBe(150);

      fireEvent.mouseMove(window, { clientX: 500 });
      expect(scrollTo).toHaveBeenLastCalledWith({
        left: 300,
        behavior: 'instant'
      });
      fireEvent.mouseUp(window);
    });

    it('drags the horizontal thumb in the opposite direction and writes negative scrollLeft in RTL', () => {
      setMode('drawn');
      const target = makeTarget({ clientWidth: 300, scrollWidth: 600 });
      target.el.style.direction = 'rtl';
      const { container } = render(
        <Scrollbars target={targetRef(target.el)} />
      );
      const root = container.firstElementChild as HTMLElement;
      const { thumb } = horizontalParts(root);
      // trackLen = 248; len = 124; travel = 124; thumb starts at the right edge
      expect(thumb.style.left).toBe('124px');

      fireEvent.mouseDown(thumb, { clientX: 100 });
      fireEvent.mouseMove(window, { clientX: 38 });
      expect(target.scrollTo).toHaveBeenLastCalledWith({
        left: -150,
        behavior: 'instant'
      });
      expect(target.geometry.scrollLeft).toBe(-150);

      fireEvent.mouseMove(window, { clientX: -300 });
      expect(target.scrollTo).toHaveBeenLastCalledWith({
        left: -300,
        behavior: 'instant'
      });
      fireEvent.mouseUp(window);
    });
  });

  describe('arrow hold-repeat', () => {
    it('repeats v-end steps after 300ms and stops on mouseup', () => {
      vi.useFakeTimers();
      const { root, geometry, scrollTo } = renderDrawn({
        clientHeight: 200,
        scrollHeight: 1000
      });
      const { end } = verticalParts(root);

      fireEvent.mouseDown(end);
      expect(scrollTo).toHaveBeenCalledTimes(1);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: ARROW_STEP,
        behavior: 'instant'
      });

      act(() => {
        vi.advanceTimersByTime(299);
      });
      expect(scrollTo).toHaveBeenCalledTimes(1);

      act(() => {
        vi.advanceTimersByTime(1 + 50);
      });
      expect(scrollTo).toHaveBeenCalledTimes(2);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: ARROW_STEP * 2,
        behavior: 'instant'
      });

      fireEvent.mouseUp(window);
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(scrollTo).toHaveBeenCalledTimes(2);
      expect(geometry.scrollTop).toBe(ARROW_STEP * 2);
    });

    it('repeats v-start steps upward', () => {
      vi.useFakeTimers();
      const { root, geometry, scrollTo } = renderDrawn({
        clientHeight: 200,
        scrollHeight: 1000
      });
      const { start } = verticalParts(root);
      geometry.scrollTop = 100;

      fireEvent.mouseDown(start);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 100 - ARROW_STEP,
        behavior: 'instant'
      });

      act(() => {
        vi.advanceTimersByTime(350);
      });
      expect(scrollTo).toHaveBeenCalledTimes(2);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 100 - ARROW_STEP * 2,
        behavior: 'instant'
      });

      fireEvent.mouseUp(window);
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(scrollTo).toHaveBeenCalledTimes(2);
    });

    it('repeats horizontal arrow steps and writes scrollLeft', () => {
      vi.useFakeTimers();
      const { root, geometry, scrollTo } = renderDrawn({
        clientWidth: 200,
        scrollWidth: 800
      });
      const { end } = horizontalParts(root);

      fireEvent.mouseDown(end);
      expect(scrollTo).toHaveBeenLastCalledWith({
        left: ARROW_STEP,
        behavior: 'instant'
      });

      act(() => {
        vi.advanceTimersByTime(350);
      });
      expect(scrollTo).toHaveBeenLastCalledWith({
        left: ARROW_STEP * 2,
        behavior: 'instant'
      });

      fireEvent.mouseUp(window);
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(scrollTo).toHaveBeenCalledTimes(2);
      expect(geometry.scrollLeft).toBe(ARROW_STEP * 2);
    });
  });

  describe('track press hold-repeat', () => {
    it('pages forward below the thumb and repeats after 400ms until mouseup', () => {
      vi.useFakeTimers();
      const { root, geometry, scrollTo } = renderDrawn({
        clientHeight: 200,
        scrollHeight: 2000
      });
      const { track, thumb } = verticalParts(root);
      mockRect(thumb, { top: 100, bottom: 150 });
      const page = 200 - 40;

      fireEvent.mouseDown(track, { clientY: 180 });
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: page,
        behavior: 'instant'
      });

      act(() => {
        vi.advanceTimersByTime(400);
      });
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(scrollTo).toHaveBeenCalledTimes(2);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: page * 2,
        behavior: 'instant'
      });

      fireEvent.mouseUp(window);
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(scrollTo).toHaveBeenCalledTimes(2);
      expect(geometry.scrollTop).toBe(page * 2);
    });

    it('pages backward when the track is pressed before the thumb', () => {
      vi.useFakeTimers();
      const { root, geometry, scrollTo } = renderDrawn({
        clientHeight: 200,
        scrollHeight: 2000
      });
      const { track, thumb } = verticalParts(root);
      mockRect(thumb, { top: 100, bottom: 150 });
      const page = 200 - 40;
      geometry.scrollTop = 500;

      fireEvent.mouseDown(track, { clientY: 20 });
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 500 - page,
        behavior: 'instant'
      });

      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(scrollTo).toHaveBeenCalledTimes(2);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 500 - page * 2,
        behavior: 'instant'
      });

      fireEvent.mouseUp(window);
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(scrollTo).toHaveBeenCalledTimes(2);
    });
  });

  describe('wheel forwarding', () => {
    it('forwards vertical wheel deltas from a bar and prevents default', () => {
      const { root, geometry, scrollTo } = renderDrawn({
        clientHeight: 200,
        scrollHeight: 1000
      });
      const { bar } = verticalParts(root);

      const event = dispatchWheel(bar, { deltaY: 50 });

      expect(event.defaultPrevented).toBe(true);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 50,
        behavior: 'instant'
      });
      expect(geometry.scrollTop).toBe(50);
    });

    it('forwards horizontal wheel deltas', () => {
      const { root, geometry, scrollTo } = renderDrawn({
        clientWidth: 200,
        scrollWidth: 1000
      });
      const { track } = horizontalParts(root);

      const event = dispatchWheel(track, { deltaX: 30 });

      expect(event.defaultPrevented).toBe(true);
      expect(scrollTo).toHaveBeenLastCalledWith({
        left: 30,
        behavior: 'instant'
      });
      expect(geometry.scrollLeft).toBe(30);
    });

    it('scales line-mode wheel deltas by 40', () => {
      const { root, scrollTo } = renderDrawn({
        clientHeight: 200,
        scrollHeight: 1000
      });

      dispatchWheel(root, { deltaY: 2, deltaMode: 1 });

      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 2 * WHEEL_LINE_DELTA,
        behavior: 'instant'
      });
    });
  });

  describe('RTL placement and scroll math', () => {
    it('places the vertical bar on the left, mirrors the horizontal flex row and reserves paddingLeft', () => {
      setMode('drawn');
      const target = makeTarget({
        clientWidth: 300,
        scrollWidth: 600,
        clientHeight: 200,
        scrollHeight: 400
      });
      target.el.style.direction = 'rtl';
      target.el.style.paddingLeft = '12px';
      target.el.style.paddingRight = '4px';
      target.el.style.paddingBottom = '8px';

      const { container, unmount } = render(
        <Scrollbars target={targetRef(target.el)} />
      );
      const root = container.firstElementChild as HTMLElement;
      const v = verticalParts(root);
      const h = horizontalParts(root);

      expect(root).toHaveClass('w95-scrollbars-rtl');
      expect(v.bar).toHaveClass('left-0', 'bottom-[26px]');
      expect(v.bar).not.toHaveClass('right-0');
      expect(h.bar).toHaveClass('flex-row-reverse', 'left-[26px]', 'right-0');
      expect(h.bar).not.toHaveClass('flex-row');
      expect(target.el.style.paddingLeft).toBe(`${12 + BAR_SIZE}px`);
      expect(target.el.style.paddingRight).toBe('4px');
      expect(target.el.style.paddingBottom).toBe(`${8 + BAR_SIZE}px`);

      unmount();
      expect(target.el.style.paddingLeft).toBe('12px');
      expect(target.el.style.paddingRight).toBe('4px');
      expect(target.el.style.paddingBottom).toBe('8px');
    });

    it('normalizes RTL scroll offsets and writes negative scrollLeft', () => {
      setMode('drawn');
      const target = makeTarget({ clientWidth: 300, scrollWidth: 600 });
      target.el.style.direction = 'rtl';
      const { container } = render(
        <Scrollbars target={targetRef(target.el)} />
      );
      const root = container.firstElementChild as HTMLElement;
      const h = horizontalParts(root);
      // trackLen = 248; len = 124; travel = 124; maxScroll = 300
      expect(h.thumb.style.width).toBe('124px');
      expect(h.thumb.style.left).toBe('124px');

      const wheel = dispatchWheel(root, { deltaX: -30 });
      expect(wheel.defaultPrevented).toBe(true);
      expect(target.scrollTo).toHaveBeenLastCalledWith({
        left: -30,
        behavior: 'instant'
      });
      expect(target.geometry.scrollLeft).toBe(-30);

      fireEvent.mouseDown(h.end);
      expect(target.scrollTo).toHaveBeenLastCalledWith({
        left: -70,
        behavior: 'instant'
      });
      fireEvent.mouseUp(window);

      target.geometry.scrollLeft = -150;
      fireEvent.scroll(target.el);
      // logical 150 / 300 * 124 = 62; left = 248 - 124 - 62 = 62
      expect(h.thumb.style.left).toBe('62px');
    });
  });

  describe('target re-measure', () => {
    it('re-measures a textarea target after an input event', async () => {
      setMode('drawn');
      const target = makeTarget(
        { clientHeight: 100, scrollHeight: 100 },
        'textarea'
      );

      const { container } = render(
        <Scrollbars target={targetRef(target.el)} />
      );
      expect(
        container.querySelector('.w95-scrollbar-button-v-start')
      ).toBeNull();
      expect(target.el.style.paddingRight).toBe('');

      target.geometry.scrollHeight = 300;
      fireEvent.input(target.el);

      await waitFor(() => {
        expect(
          container.querySelector('.w95-scrollbar-button-v-start')
        ).not.toBeNull();
      });
      expect(target.el.style.paddingRight).toBe(`${BAR_SIZE}px`);
    });

    it('re-measures when a child fires a non-bubbling load event', () => {
      setMode('drawn');
      const target = makeTarget({ clientHeight: 100, scrollHeight: 100 });
      const image = document.createElement('img');
      target.el.appendChild(image);

      const { container } = render(
        <Scrollbars target={targetRef(target.el)} />
      );
      expect(
        container.querySelector('.w95-scrollbar-button-v-start')
      ).toBeNull();

      target.geometry.scrollHeight = 400;
      act(() => {
        image.dispatchEvent(new Event('load'));
      });

      expect(
        container.querySelector('.w95-scrollbar-button-v-start')
      ).not.toBeNull();
      expect(target.el.style.paddingRight).toBe(`${BAR_SIZE}px`);
    });
  });

  describe('scroll preservation', () => {
    const paddingKeys = [
      'paddingTop',
      'paddingRight',
      'paddingBottom',
      'paddingLeft'
    ] as const;

    const readPaddings = (el: HTMLElement) => {
      const values = {} as Record<(typeof paddingKeys)[number], number>;
      for (const key of paddingKeys) {
        values[key] = parseFloat(el.style[key]) || 0;
      }
      return values;
    };

    /*
     * Simulates the browser clamping the scroll offset when a layout read
     * (getComputedStyle here) forces layout after reserved padding is removed.
     */
    const installTransientClamp = (el: HTMLElement, geometry: Geometry) => {
      let seen = readPaddings(el);
      const original = window.getComputedStyle.bind(window);
      vi.spyOn(window, 'getComputedStyle').mockImplementation((node, pseudo) => {
        if (node === el) {
          const current = readPaddings(el);
          const lostRight = Math.max(0, seen.paddingRight - current.paddingRight);
          const lostLeft = Math.max(0, seen.paddingLeft - current.paddingLeft);
          const lostBottom = Math.max(0, seen.paddingBottom - current.paddingBottom);
          if (lostBottom > 0) {
            geometry.scrollTop = Math.max(0, geometry.scrollTop - lostBottom);
          }
          if (lostRight > 0) {
            geometry.scrollLeft = Math.max(0, geometry.scrollLeft - lostRight);
          }
          if (lostLeft > 0) {
            geometry.scrollLeft = Math.min(0, geometry.scrollLeft + lostLeft);
          }
          seen = current;
        }
        return original(node, pseudo);
      });
    };

    it('keeps scroll and reserved padding across a parent re-render with a fresh target ref', () => {
      setMode('drawn');
      const target = makeTarget({
        clientWidth: 200,
        scrollWidth: 300,
        clientHeight: 100,
        scrollHeight: 300
      });
      target.el.style.paddingRight = '4px';
      target.el.style.paddingBottom = '8px';

      const { rerender } = render(
        <Scrollbars target={targetRef(target.el)} />
      );
      installTransientClamp(target.el, target.geometry);
      target.geometry.scrollTop = 50;
      target.geometry.scrollLeft = 40;

      const records: MutationRecord[] = [];
      const observer = new MutationObserver(list => {
        records.push(...list);
      });
      observer.observe(target.el, {
        attributes: true,
        attributeFilter: ['style']
      });

      rerender(<Scrollbars target={targetRef(target.el)} />);
      records.push(...observer.takeRecords());
      observer.disconnect();

      expect(records).toHaveLength(0);
      expect(target.geometry.scrollTop).toBe(50);
      expect(target.geometry.scrollLeft).toBe(40);
      expect(target.el.style.paddingRight).toBe(`${4 + BAR_SIZE}px`);
      expect(target.el.style.paddingBottom).toBe(`${8 + BAR_SIZE}px`);
    });

    it('preserves scroll when a bar appears while scrolled and disappears again', () => {
      setMode('drawn');
      const target = makeTarget({
        clientWidth: 200,
        scrollWidth: 200,
        clientHeight: 200,
        scrollHeight: 400
      });
      target.el.style.paddingRight = '4px';
      target.el.style.paddingBottom = '8px';

      const { container } = render(
        <Scrollbars target={targetRef(target.el)} />
      );
      installTransientClamp(target.el, target.geometry);
      target.geometry.scrollTop = 120;

      expect(
        container.querySelector('.w95-scrollbar-button-h-start')
      ).toBeNull();
      expect(target.el.style.paddingRight).toBe(`${4 + BAR_SIZE}px`);

      target.geometry.scrollWidth = 300;
      fireEvent.input(target.el);

      expect(
        container.querySelector('.w95-scrollbar-button-h-start')
      ).not.toBeNull();
      expect(target.el.style.paddingRight).toBe(`${4 + BAR_SIZE}px`);
      expect(target.el.style.paddingBottom).toBe(`${8 + BAR_SIZE}px`);
      expect(target.geometry.scrollTop).toBe(120);

      target.geometry.scrollWidth = 200;
      fireEvent.input(target.el);

      expect(
        container.querySelector('.w95-scrollbar-button-h-start')
      ).toBeNull();
      expect(target.el.style.paddingBottom).toBe('8px');
      expect(target.el.style.paddingRight).toBe(`${4 + BAR_SIZE}px`);
      expect(target.geometry.scrollTop).toBe(120);
    });

    it('restores physical negative scrollLeft in RTL after a bar disappears', () => {
      setMode('drawn');
      const target = makeTarget({
        clientWidth: 200,
        scrollWidth: 300,
        clientHeight: 200,
        scrollHeight: 150
      });
      target.el.style.direction = 'rtl';
      target.el.style.paddingLeft = '12px';
      target.el.style.paddingRight = '4px';
      target.el.style.paddingBottom = '8px';

      const { container } = render(
        <Scrollbars target={targetRef(target.el)} />
      );
      installTransientClamp(target.el, target.geometry);
      target.geometry.scrollLeft = -80;

      expect(
        container.querySelector('.w95-scrollbar-button-v-start')
      ).toBeNull();

      target.geometry.scrollHeight = 400;
      fireEvent.input(target.el);

      expect(
        container.querySelector('.w95-scrollbar-button-v-start')
      ).not.toBeNull();
      expect(target.el.style.paddingLeft).toBe(`${12 + BAR_SIZE}px`);
      expect(target.geometry.scrollLeft).toBe(-80);

      target.geometry.scrollHeight = 150;
      fireEvent.input(target.el);

      expect(
        container.querySelector('.w95-scrollbar-button-v-start')
      ).toBeNull();
      expect(target.el.style.paddingLeft).toBe('12px');
      expect(target.geometry.scrollLeft).toBe(-80);
      expect(target.scrollTo).toHaveBeenLastCalledWith({
        top: 0,
        left: -80,
        behavior: 'instant'
      });
    });
  });

  describe('observer and listener cleanup', () => {
    it('removes listeners and observers on unmount without errors or warnings', () => {
      vi.useFakeTimers();
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { el, geometry, scrollTo, root, unmount } = renderDrawn({
        clientHeight: 200,
        scrollHeight: 1000
      });
      const { end } = verticalParts(root);

      fireEvent.mouseDown(end);
      expect(scrollTo).toHaveBeenCalledTimes(1);
      expect(geometry.scrollTop).toBe(ARROW_STEP);

      unmount();
      const calls = scrollTo.mock.calls.length;

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      fireEvent.mouseUp(window);
      fireEvent.mouseMove(window, { clientY: 50 });
      fireEvent.input(el);
      fireEvent.scroll(el);
      act(() => {
        el.dispatchEvent(new Event('load'));
      });

      expect(scrollTo).toHaveBeenCalledTimes(calls);
      expect(error).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
    });

    it('stops an in-progress thumb drag when unmounted', () => {
      const { root, scrollTo, unmount } = renderDrawn({
        clientHeight: 200,
        scrollHeight: 400
      });
      const { thumb } = verticalParts(root);

      fireEvent.mouseDown(thumb, { clientY: 0 });
      fireEvent.mouseMove(window, { clientY: 37 });
      expect(scrollTo).toHaveBeenCalledTimes(1);

      unmount();
      fireEvent.mouseMove(window, { clientY: 74 });
      expect(scrollTo).toHaveBeenCalledTimes(1);
    });
  });
});
