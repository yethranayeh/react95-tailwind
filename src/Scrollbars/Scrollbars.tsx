import React, {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import { cva } from 'class-variance-authority';

import useForkRef from '../common/hooks/useForkRef';
import { cn } from '../common/utils';
import { CommonStyledProps } from '../types';
import { useScrollbarMode } from './useScrollbarMode';

export type ScrollbarsVariant = 'default' | 'flat';

export type ScrollbarsProps = {
  /** Element whose overflow is measured and scrolled. */
  target: React.RefObject<HTMLElement | null>;
  variant?: ScrollbarsVariant;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const BAR_SIZE = 26;
const ARROW_STEP = 40;
const ARROW_DELAY = 300;
const ARROW_INTERVAL = 50;
const PAGE_DELAY = 400;
const PAGE_INTERVAL = 100;
const PAGE_OVERLAP = 40;
const WHEEL_LINE_DELTA = 40;

const scrollbarsVariants = cva(
  'pointer-events-none absolute inset-0 z-10 select-none',
  {
    variants: {
      variant: {
        default: '',
        flat: 'w95-scrollbar-flat'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
);

type Metrics = {
  vertical: boolean;
  horizontal: boolean;
  rtl: boolean;
  clientWidth: number;
  clientHeight: number;
  scrollWidth: number;
  scrollHeight: number;
};

const emptyMetrics = (): Metrics => ({
  vertical: false,
  horizontal: false,
  rtl: false,
  clientWidth: 0,
  clientHeight: 0,
  scrollWidth: 0,
  scrollHeight: 0
});

/* Track length along an axis, subtracting the corner and both arrow buttons. */
const trackLength = (axis: 'x' | 'y', m: Metrics) => {
  if (axis === 'y') {
    return Math.max(
      0,
      m.clientHeight - (m.horizontal ? BAR_SIZE : 0) - BAR_SIZE * 2
    );
  }
  return Math.max(
    0,
    m.clientWidth - (m.vertical ? BAR_SIZE : 0) - BAR_SIZE * 2
  );
};

/* Thumb length along the track, never under 26px unless the track is shorter. */
const thumbLength = (trackLen: number, client: number, scroll: number) => {
  if (trackLen <= 0) return 0;
  if (scroll <= 0) return trackLen;
  const minLen = Math.min(BAR_SIZE, trackLen);
  return Math.min(trackLen, Math.max(minLen, Math.round((trackLen * client) / scroll)));
};

const logicalOffset = (el: HTMLElement, axis: 'x' | 'y', rtl: boolean) => {
  if (axis === 'y') return el.scrollTop;
  return rtl ? -el.scrollLeft : el.scrollLeft;
};

const Scrollbars = forwardRef<HTMLDivElement, ScrollbarsProps>(
  (
    {
      target,
      variant = 'default',
      className,
      style,
      as: Component = 'div',
      ...otherProps
    },
    ref
  ) => {
    const mode = useScrollbarMode(true);

    const rootRef = useRef<HTMLDivElement | null>(null);
    const handleRef = useForkRef(ref, rootRef);
    const vBarRef = useRef<HTMLDivElement | null>(null);
    const vTrackRef = useRef<HTMLDivElement | null>(null);
    const vThumbRef = useRef<HTMLDivElement | null>(null);
    const hBarRef = useRef<HTMLDivElement | null>(null);
    const hTrackRef = useRef<HTMLDivElement | null>(null);
    const hThumbRef = useRef<HTMLDivElement | null>(null);

    const [vertical, setVertical] = useState(false);
    const [horizontal, setHorizontal] = useState(false);
    const [rtl, setRtl] = useState(false);
    const [targetEl, setTargetEl] = useState<HTMLElement | null>(null);

    const metricsRef = useRef<Metrics>(emptyMetrics());
    const stopRepeatRef = useRef<(() => void) | null>(null);
    const stopDragRef = useRef<(() => void) | null>(null);
    const scrollSnapshotRef = useRef<{
      el: HTMLElement;
      top: number;
      left: number;
    } | null>(null);

    /*
     * Follow the element behind the ref, so dependency lists react to a real
     * target change rather than to a fresh ref object on every parent render.
     */
    useIsomorphicLayoutEffect(() => {
      const el = target.current;
      setTargetEl(previous => (previous === el ? previous : el));
    });

    /*
     * Direct DOM writes for the thumb only. Called from scroll/resize handlers
     * so a scroll never re-renders React; only structural facts live in state.
     */
    const updateThumbs = useCallback(() => {
      const el = targetEl;
      if (el === null) return;
      const m = metricsRef.current;

      const vThumb = vThumbRef.current;
      if (m.vertical && vThumb !== null) {
        const trackLen = trackLength('y', m);
        const len = thumbLength(trackLen, m.clientHeight, m.scrollHeight);
        const maxScroll = Math.max(0, m.scrollHeight - m.clientHeight);
        const travel = trackLen - len;
        const offset =
          maxScroll > 0
            ? Math.min(1, Math.max(0, el.scrollTop / maxScroll)) * travel
            : 0;
        vThumb.style.height = `${len}px`;
        vThumb.style.top = `${offset}px`;
      }

      const hThumb = hThumbRef.current;
      if (m.horizontal && hThumb !== null) {
        const trackLen = trackLength('x', m);
        const len = thumbLength(trackLen, m.clientWidth, m.scrollWidth);
        const maxScroll = Math.max(0, m.scrollWidth - m.clientWidth);
        const travel = trackLen - len;
        const logical = logicalOffset(el, 'x', m.rtl);
        const offset =
          maxScroll > 0
            ? Math.min(1, Math.max(0, logical / maxScroll)) * travel
            : 0;
        hThumb.style.width = `${len}px`;
        // In RTL the inline start is the right edge of the track.
        hThumb.style.left = `${
          m.rtl ? trackLen - len - offset : offset
        }px`;
      }
    }, [targetEl]);

    const measure = useCallback(() => {
      const el = targetEl;
      if (el === null) return;
      const isRtl =
        typeof getComputedStyle === 'function' &&
        getComputedStyle(el).direction === 'rtl';
      const nextVertical = el.scrollHeight > el.clientHeight;
      const nextHorizontal = el.scrollWidth > el.clientWidth;
      metricsRef.current = {
        vertical: nextVertical,
        horizontal: nextHorizontal,
        rtl: isRtl,
        clientWidth: el.clientWidth,
        clientHeight: el.clientHeight,
        scrollWidth: el.scrollWidth,
        scrollHeight: el.scrollHeight
      };
      setVertical(prev => (prev === nextVertical ? prev : nextVertical));
      setHorizontal(prev => (prev === nextHorizontal ? prev : nextHorizontal));
      setRtl(prev => (prev === isRtl ? prev : isRtl));
      updateThumbs();
    }, [targetEl, updateThumbs]);

    /*
     * Scroll programmatically with `behavior: 'instant'` so a CSS
     * `scroll-behavior: smooth` cannot animate our bar clicks or drag.
     */
    const setScroll = useCallback(
      (el: HTMLElement, axis: 'x' | 'y', value: number) => {
        if (axis === 'y') {
          const max = Math.max(0, el.scrollHeight - el.clientHeight);
          const next = Math.min(max, Math.max(0, value));
          if (typeof el.scrollTo === 'function') {
            el.scrollTo({ top: next, behavior: 'instant' });
          } else {
            el.scrollTop = next;
          }
          return;
        }
        const max = Math.max(0, el.scrollWidth - el.clientWidth);
        const next = Math.min(max, Math.max(0, value));
        // RTL scrollLeft is 0 at the start and negative toward the end.
        const physical = metricsRef.current.rtl ? -next : next;
        if (typeof el.scrollTo === 'function') {
          el.scrollTo({ left: physical, behavior: 'instant' });
        } else {
          el.scrollLeft = physical;
        }
      },
      []
    );

    const stopRepeat = useCallback(() => {
      stopRepeatRef.current?.();
      stopRepeatRef.current = null;
    }, []);

    /*
     * Hold-to-repeat for arrow buttons and track pages: one step at once, then
     * repeat after an initial delay. Window mouseup and blur end the repeat.
     */
    const startRepeat = useCallback(
      (step: () => void, delay: number, interval: number) => {
        stopRepeat();
        let intervalId: number | null = null;
        const timeoutId = window.setTimeout(() => {
          intervalId = window.setInterval(step, interval);
        }, delay);
        const onUp = () => stopRepeat();
        window.addEventListener('mouseup', onUp);
        window.addEventListener('blur', onUp);
        stopRepeatRef.current = () => {
          window.clearTimeout(timeoutId);
          if (intervalId !== null) window.clearInterval(intervalId);
          window.removeEventListener('mouseup', onUp);
          window.removeEventListener('blur', onUp);
        };
      },
      [stopRepeat]
    );

    useEffect(
      () => () => {
        stopRepeatRef.current?.();
        stopDragRef.current?.();
      },
      []
    );

    /* Snapshot the target's scrollbar classes and restore them on cleanup. */
    useEffect(() => {
      const el = targetEl;
      if (el === null || mode === 'pending') return;
      const hadCustom = el.classList.contains('custom-scrollbar');
      const hadFlat = el.classList.contains('custom-scrollbar-flat');
      const hadHidden = el.classList.contains('w95-scrollbar-hidden');

      if (mode === 'css') {
        el.classList.add('custom-scrollbar');
        if (variant === 'flat') el.classList.add('custom-scrollbar-flat');
      } else if (mode === 'drawn') {
        // The unlayered guard wins over .custom-scrollbar's thin fallback bar.
        el.classList.add('w95-scrollbar-hidden');
      } else {
        el.classList.remove('custom-scrollbar', 'custom-scrollbar-flat');
      }

      return () => {
        el.classList.toggle('custom-scrollbar', hadCustom);
        el.classList.toggle('custom-scrollbar-flat', hadFlat);
        el.classList.toggle('w95-scrollbar-hidden', hadHidden);
      };
    }, [mode, variant, targetEl]);

    /*
     * Reserve a 26px strip inside the target only for the axes that overflow,
     * on the inline-end side. The overlay bars sit exactly over that strip, so
     * the target's outer size stays the same and content is never covered.
     */
    useIsomorphicLayoutEffect(() => {
      if (mode !== 'drawn') {
        scrollSnapshotRef.current = null;
        return;
      }
      const el = targetEl;
      if (el === null) {
        scrollSnapshotRef.current = null;
        return;
      }

      /*
       * Restoring the caller's padding before reading layout can clamp the
       * scroll position, so reuse the position captured before cleanup (or read
       * it now on a first mount) and put it back once the padding is applied.
       */
      const pending = scrollSnapshotRef.current;
      scrollSnapshotRef.current = null;
      const snapshot =
        pending !== null && pending.el === el
          ? pending
          : { el, top: el.scrollTop, left: el.scrollLeft };

      const previousRight = el.style.paddingRight;
      const previousLeft = el.style.paddingLeft;
      const previousBottom = el.style.paddingBottom;
      const previousWidth = el.style.width;
      const previousHeight = el.style.height;

      // Reset to the caller's values before reading, so the 26px is never
      // counted twice when the effect re-runs for a visibility change.
      el.style.paddingRight = previousRight;
      el.style.paddingLeft = previousLeft;
      el.style.paddingBottom = previousBottom;
      el.style.width = previousWidth;
      el.style.height = previousHeight;
      const computed = getComputedStyle(el);
      const baseRight = parseFloat(computed.paddingRight) || 0;
      const baseLeft = parseFloat(computed.paddingLeft) || 0;
      const baseBottom = parseFloat(computed.paddingBottom) || 0;
      const baseOuterWidth = el.offsetWidth;
      const baseOuterHeight = el.offsetHeight;

      if (vertical) {
        if (rtl) {
          el.style.paddingLeft = `${baseLeft + BAR_SIZE}px`;
        } else {
          el.style.paddingRight = `${baseRight + BAR_SIZE}px`;
        }
      }
      if (horizontal) {
        el.style.paddingBottom = `${baseBottom + BAR_SIZE}px`;
      }

      // An auto-height (or auto-width) target with border-box sizing grows
      // when padding is added; pin the outer size it had before the padding.
      if (
        vertical &&
        baseOuterWidth > 0 &&
        el.offsetWidth > baseOuterWidth
      ) {
        el.style.width = `${baseOuterWidth}px`;
      }
      if (
        horizontal &&
        baseOuterHeight > 0 &&
        el.offsetHeight > baseOuterHeight
      ) {
        el.style.height = `${baseOuterHeight}px`;
      }

      if (el.scrollTop !== snapshot.top || el.scrollLeft !== snapshot.left) {
        if (typeof el.scrollTo === 'function') {
          el.scrollTo({
            top: snapshot.top,
            left: snapshot.left,
            behavior: 'instant'
          });
        } else {
          el.scrollTop = snapshot.top;
          el.scrollLeft = snapshot.left;
        }
      }

      // Re-evaluate overflow synchronously after the padding write; jsdom has
      // no ResizeObserver and real observers may lag behind the layout change.
      measure();

      return () => {
        // Capture before restoring styles, which can trigger a layout clamp.
        scrollSnapshotRef.current = {
          el,
          top: el.scrollTop,
          left: el.scrollLeft
        };
        el.style.paddingRight = previousRight;
        el.style.paddingLeft = previousLeft;
        el.style.paddingBottom = previousBottom;
        el.style.width = previousWidth;
        el.style.height = previousHeight;
      };
    }, [mode, vertical, horizontal, rtl, targetEl, measure]);

    /* Observers and listeners only while drawn bars are active. */
    useEffect(() => {
      if (mode !== 'drawn') return;
      const el = targetEl;
      if (el === null) return;

      measure();

      const onScroll = () => updateThumbs();
      const onInput = () => measure();
      el.addEventListener('scroll', onScroll, { passive: true });
      el.addEventListener('input', onInput);
      // Capture-phase `load` from an image or font inside can change scroll
      // size without a DOM mutation or target resize; `load` does not bubble.
      el.addEventListener('load', onInput, true);

      const rafId =
        typeof requestAnimationFrame === 'function'
          ? requestAnimationFrame(measure)
          : null;

      let resizeObserver: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(measure);
        resizeObserver.observe(el);
      }

      let mutationObserver: MutationObserver | undefined;
      if (typeof MutationObserver !== 'undefined') {
        mutationObserver = new MutationObserver(measure);
        // Deliberately no attributes: our own padding and class writes must
        // not re-trigger measure in a loop.
        mutationObserver.observe(el, {
          childList: true,
          subtree: true,
          characterData: true
        });
      }

      return () => {
        el.removeEventListener('scroll', onScroll);
        el.removeEventListener('input', onInput);
        el.removeEventListener('load', onInput, true);
        if (rafId !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId);
        }
        resizeObserver?.disconnect();
        mutationObserver?.disconnect();
      };
    }, [mode, targetEl, measure, updateThumbs]);

    /*
     * The bar overlay is pointer-events-none; bars are pointer-events-auto, so
     * a wheel over a bar would miss the target. A non-passive wheel listener
     * forwards it manually.
     */
    useEffect(() => {
      if (mode !== 'drawn') return;
      const root = rootRef.current;
      if (root === null) return;

      const onWheel = (event: WheelEvent) => {
        const el = targetEl;
        if (el === null) return;
        event.preventDefault();
        const unit = event.deltaMode === 1 ? WHEEL_LINE_DELTA : 1;
        if (event.deltaY !== 0) {
          setScroll(el, 'y', el.scrollTop + event.deltaY * unit);
        }
        if (event.deltaX !== 0) {
          const isRtl = metricsRef.current.rtl;
          const current = logicalOffset(el, 'x', isRtl);
          // Positive deltaX moves physically right: toward the start in RTL.
          const delta = isRtl ? -event.deltaX * unit : event.deltaX * unit;
          setScroll(el, 'x', current + delta);
        }
      };

      root.addEventListener('wheel', onWheel, { passive: false });
      return () => root.removeEventListener('wheel', onWheel);
    }, [mode, targetEl, setScroll]);

    /* Attach the freshly rendered thumb nodes after a structural change. */
    useIsomorphicLayoutEffect(() => {
      if (mode === 'drawn') updateThumbs();
    });

    const handleArrowDown = (
      axis: 'x' | 'y',
      direction: -1 | 1,
      event: React.MouseEvent<HTMLDivElement>
    ) => {
      event.preventDefault();
      event.stopPropagation();
      const el = target.current;
      if (el === null) return;
      const step = () => {
        const current = logicalOffset(el, axis, metricsRef.current.rtl);
        setScroll(el, axis, current + direction * ARROW_STEP);
      };
      step();
      startRepeat(step, ARROW_DELAY, ARROW_INTERVAL);
    };

    const handleTrackDown = (
      axis: 'x' | 'y',
      event: React.MouseEvent<HTMLDivElement>
    ) => {
      event.preventDefault();
      const el = target.current;
      if (el === null) return;
      const track = axis === 'y' ? vTrackRef.current : hTrackRef.current;
      const thumb = axis === 'y' ? vThumbRef.current : hThumbRef.current;
      if (track === null || thumb === null) return;

      const thumbRect = thumb.getBoundingClientRect();
      const isRtl = metricsRef.current.rtl;
      let before: boolean;
      if (axis === 'y') {
        before = event.clientY < thumbRect.top;
      } else if (isRtl) {
        before = event.clientX > thumbRect.right;
      } else {
        before = event.clientX < thumbRect.left;
      }

      const visibleLength = axis === 'y' ? el.clientHeight : el.clientWidth;
      const page = Math.max(1, visibleLength - PAGE_OVERLAP);
      const direction = before ? -1 : 1;
      const step = () => {
        const current = logicalOffset(el, axis, metricsRef.current.rtl);
        setScroll(el, axis, current + direction * page);
      };
      step();
      startRepeat(step, PAGE_DELAY, PAGE_INTERVAL);
    };

    const handleThumbDown = (
      axis: 'x' | 'y',
      event: React.MouseEvent<HTMLDivElement>
    ) => {
      event.preventDefault();
      event.stopPropagation();
      const el = target.current;
      if (el === null) return;
      const m = metricsRef.current;
      const client = axis === 'y' ? m.clientHeight : m.clientWidth;
      const total = axis === 'y' ? m.scrollHeight : m.scrollWidth;
      const trackLen = trackLength(axis, m);
      const len = thumbLength(trackLen, client, total);
      const travel = trackLen - len;
      if (travel <= 0) return;
      const maxScroll = Math.max(0, total - client);
      const startCoord = axis === 'y' ? event.clientY : event.clientX;
      const startOffset = logicalOffset(el, axis, m.rtl);

      const onMove = (moveEvent: MouseEvent) => {
        const coord = axis === 'y' ? moveEvent.clientY : moveEvent.clientX;
        const rawDelta = coord - startCoord;
        // In RTL, moving the thumb physically left raises the logical offset.
        const logicalDelta = axis === 'x' && m.rtl ? -rawDelta : rawDelta;
        setScroll(el, axis, startOffset + (logicalDelta / travel) * maxScroll);
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        window.removeEventListener('blur', onUp);
        stopDragRef.current = null;
      };

      stopDragRef.current?.();
      stopDragRef.current = onUp;
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      window.addEventListener('blur', onUp);
    };

    if (mode !== 'drawn') return null;

    const verticalBar = vertical ? (
      <div
        ref={vBarRef}
        className={cn(
          'pointer-events-auto absolute top-0 flex w-[26px] flex-col',
          horizontal ? 'bottom-[26px]' : 'bottom-0',
          rtl ? 'left-0' : 'right-0'
        )}
        onMouseDown={event => event.preventDefault()}
      >
        <div
          className='w95-scrollbar-button w95-scrollbar-button-v-start pointer-events-auto shrink-0'
          onMouseDown={event => handleArrowDown('y', -1, event)}
        />
        <div
          ref={vTrackRef}
          className='w95-scrollbar-track pointer-events-auto relative min-h-0 flex-1 overflow-hidden'
          onMouseDown={event => handleTrackDown('y', event)}
        >
          <div
            ref={vThumbRef}
            className='w95-scrollbar-thumb pointer-events-auto absolute w-full'
            onMouseDown={event => handleThumbDown('y', event)}
          />
        </div>
        <div
          className='w95-scrollbar-button w95-scrollbar-button-v-end pointer-events-auto shrink-0'
          onMouseDown={event => handleArrowDown('y', 1, event)}
        />
      </div>
    ) : null;

    const horizontalBar = horizontal ? (
      <div
        ref={hBarRef}
        className={cn(
          'pointer-events-auto absolute bottom-0 flex h-[26px]',
          rtl ? 'flex-row-reverse' : 'flex-row',
          vertical
            ? rtl
              ? 'left-[26px] right-0'
              : 'left-0 right-[26px]'
            : 'left-0 right-0'
        )}
        onMouseDown={event => event.preventDefault()}
      >
        <div
          className='w95-scrollbar-button w95-scrollbar-button-h-start pointer-events-auto shrink-0'
          onMouseDown={event => handleArrowDown('x', -1, event)}
        />
        <div
          ref={hTrackRef}
          className='w95-scrollbar-track pointer-events-auto relative min-w-0 flex-1 overflow-hidden'
          onMouseDown={event => handleTrackDown('x', event)}
        >
          <div
            ref={hThumbRef}
            className='w95-scrollbar-thumb pointer-events-auto absolute h-full'
            onMouseDown={event => handleThumbDown('x', event)}
          />
        </div>
        <div
          className='w95-scrollbar-button w95-scrollbar-button-h-end pointer-events-auto shrink-0'
          onMouseDown={event => handleArrowDown('x', 1, event)}
        />
      </div>
    ) : null;

    const corner =
      vertical && horizontal ? (
        <div
          className={cn(
            'w95-scrollbar-corner pointer-events-auto absolute bottom-0 h-[26px] w-[26px]',
            rtl ? 'left-0' : 'right-0'
          )}
          onMouseDown={event => event.preventDefault()}
        />
      ) : null;

    return (
      <Component
        {...otherProps}
        ref={handleRef}
        aria-hidden='true'
        className={cn(
          scrollbarsVariants({ variant }),
          rtl && 'w95-scrollbars-rtl',
          className
        )}
        style={style}
      >
        {verticalBar}
        {horizontalBar}
        {corner}
      </Component>
    );
  }
);

Scrollbars.displayName = 'Scrollbars';

export { Scrollbars };
