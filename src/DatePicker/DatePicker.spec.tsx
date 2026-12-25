// Ported in the Tailwind era: plain `render`, no ThemeProvider and no style
// rules. The DatePicker renders the real Select, so the popover polyfill and
// positioning mock below mirror `Select.spec.tsx`; without them the month menu
// stays `display: none` in jsdom.

import { fireEvent, render, screen } from '@testing-library/react';
import React, { createRef } from 'react';

import { DatePicker__UNSTABLE } from './DatePicker';

const mocks = vi.hoisted(() => {
  const cleanup = vi.fn();
  const position = vi.fn(() => cleanup);

  return { cleanup, position };
});

vi.mock('@ui-sdk/core', () => ({ position: mocks.position }));

const OCTOBER_16 = '2026-10-16T00:00:00.000Z';

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

/*
 * jsdom 31 applies `[popover]:not(:popover-open) { display: none }` and ships
 * no popover API, so the month dropdown would stay hidden and out of the
 * accessibility tree. These methods are added, never replaced, and removed
 * again afterwards.
 */
const popoverMethods = ['showPopover', 'hidePopover'] as const;
const addedPopoverMethods: string[] = [];

beforeAll(() => {
  for (const method of popoverMethods) {
    if (typeof HTMLElement.prototype[method] === 'function') {
      continue;
    }

    Object.defineProperty(HTMLElement.prototype, method, {
      configurable: true,
      value(this: HTMLElement) {
        this.style.display = method === 'showPopover' ? 'block' : 'none';
      }
    });
    addedPopoverMethods.push(method);
  }
});

afterAll(() => {
  for (const method of addedPopoverMethods) {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>)[method];
  }
});

const gridcells = () => screen.getAllByRole('gridcell');

const selectedCell = () => {
  const selected = gridcells().filter(
    (cell) => cell.getAttribute('aria-selected') === 'true'
  );

  expect(selected).toHaveLength(1);

  return selected[0];
};

const focusedCell = () => {
  const focused = gridcells().filter((cell) => cell.tabIndex === 0);

  expect(focused).toHaveLength(1);

  return focused[0];
};

/** Opens the month dropdown by its trigger and picks an option with the mouse. */
const chooseMonth = (fromMonth: string, toMonth: string) => {
  fireEvent.mouseDown(screen.getByRole('button', { name: fromMonth }));

  const option = screen.getByRole('option', { name: toMonth });
  fireEvent.mouseEnter(option);
  fireEvent.mouseDown(option);
  fireEvent.click(option);
};

/** Steps the year NumberInput with its increment/decrement buttons. */
const stepYear = (times: number) => {
  const button = screen.getByTestId(times > 0 ? 'increment' : 'decrement');
  for (let i = 0; i < Math.abs(times); i += 1) {
    fireEvent.click(button);
  }
};

const pressKeyOnFocusedCell = (
  key: string,
  options: Record<string, unknown> = {}
) => {
  const active = document.activeElement as HTMLElement;
  expect(active).toHaveAttribute('role', 'gridcell');
  fireEvent.keyDown(active, { key, ...options });
};

const clickOK = () =>
  fireEvent.click(screen.getByRole('button', { name: 'OK' }));

describe('<DatePicker />', () => {
  describe('exports and structure', () => {
    it('exposes DatePicker__UNSTABLE with displayName DatePicker', () => {
      expect(DatePicker__UNSTABLE.displayName).toBe('DatePicker');
    });

    it('forwards its ref to the Window root', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(
        <DatePicker__UNSTABLE date={OCTOBER_16} ref={ref} />
      );

      expect(ref.current).toBe(container.firstElementChild);
      expect(ref.current).toHaveClass('border-window');
    });

    it('renders WindowHeader with Date and the 📆 emoji span', () => {
      const { container } = render(<DatePicker__UNSTABLE date={OCTOBER_16} />);
      const header = container.querySelector('.window-header');
      const emoji = screen.getByRole('img', { name: '📆' });

      expect(header).not.toBeNull();
      expect(header).toHaveTextContent('Date');
      expect(header).toContainElement(emoji);
      expect(emoji).toHaveTextContent('📆');
    });

    it('renders the month Select, year NumberInput, Cancel and OK', () => {
      render(
        <DatePicker__UNSTABLE
          date={OCTOBER_16}
          onAccept={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(
        screen.getByRole('button', { name: 'October' })
      ).toBeInTheDocument();
      expect(screen.getByRole('spinbutton')).toHaveValue(2026);
      expect(
        screen.getByRole('button', { name: 'Cancel' })
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'OK' })).toBeInTheDocument();
    });
  });

  describe('single-date ISO acceptance', () => {
    it('accepts the date as date-only YYYY-MM-DD, never a timestamp', () => {
      const onAccept = vi.fn();
      render(
        <DatePicker__UNSTABLE date={OCTOBER_16} onAccept={onAccept} />
      );

      clickOK();

      expect(onAccept).toHaveBeenCalledTimes(1);
      expect(onAccept).toHaveBeenCalledWith('2026-10-16');
      expect(onAccept.mock.calls[0][0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('invalid initial dates', () => {
    it.each([
      '2023-02-31T00:00:00.000Z',
      '2023-02-29T00:00:00.000Z',
      '2023-13-01T00:00:00.000Z',
      '2023-1-1T00:00:00.000Z',
      'not-a-date'
    ])('rejects %s with a RangeError naming the input', (input) => {
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(vi.fn());
      let caught: unknown;

      try {
        render(<DatePicker__UNSTABLE date={input} />);
      } catch (error) {
        caught = error;
      } finally {
        consoleError.mockRestore();
      }

      expect(caught).toBeInstanceOf(RangeError);
      expect((caught as RangeError).message).toContain(input);
    });

    it('renders a leap day in a leap year', () => {
      render(<DatePicker__UNSTABLE date='2024-02-29T00:00:00.000Z' />);

      expect(screen.getByRole('grid', { name: 'February 2024' })).toBeVisible();
      expect(selectedCell()).toHaveTextContent('29');
    });
  });

  describe('UTC round trips', () => {
    it.each([
      ['2023-03-01T00:00:00.000Z', '2023-03-01', 'March 2023'],
      ['2023-03-01T00:30:00+14:00', '2023-02-28', 'February 2023'],
      ['2023-02-28T23:30:00-05:00', '2023-03-01', 'March 2023']
    ])(
      'parses %s as %s in UTC and emits %s',
      (input, expected, gridLabel) => {
        const onAccept = vi.fn();
        render(
          <DatePicker__UNSTABLE date={input} onAccept={onAccept} />
        );

        expect(
          screen.getByRole('grid', { name: gridLabel })
        ).toBeInTheDocument();
        expect(selectedCell()).toHaveAttribute(
          'data-day',
          String(Number(expected.slice(8)))
        );

        clickOK();

        expect(onAccept).toHaveBeenCalledWith(expected);
      }
    );
  });

  describe('state coherence on month and year changes', () => {
    it('clamps Jan 31 to Feb 28 when February is picked', () => {
      const onAccept = vi.fn();
      render(
        <DatePicker__UNSTABLE
          date='2023-01-31T00:00:00.000Z'
          onAccept={onAccept}
        />
      );

      chooseMonth('January', 'February');

      expect(
        screen.getByRole('grid', { name: 'February 2023' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'February' })
      ).toBeInTheDocument();
      expect(selectedCell()).toHaveTextContent('28');
      expect(selectedCell()).toHaveAttribute(
        'aria-label',
        'Tuesday, February 28, 2023'
      );

      clickOK();

      expect(onAccept).toHaveBeenCalledWith('2023-02-28');
    });

    it('clamps Feb 29 to Feb 28 when a leap year becomes non-leap', () => {
      const onAccept = vi.fn();
      render(
        <DatePicker__UNSTABLE
          date='2024-02-29T00:00:00.000Z'
          onAccept={onAccept}
        />
      );

      stepYear(-1);

      expect(screen.getByRole('spinbutton')).toHaveValue(2023);
      expect(
        screen.getByRole('grid', { name: 'February 2023' })
      ).toBeInTheDocument();
      expect(selectedCell()).toHaveTextContent('28');
      expect(selectedCell()).toHaveAttribute(
        'aria-label',
        'Tuesday, February 28, 2023'
      );

      clickOK();

      expect(onAccept).toHaveBeenCalledWith('2023-02-28');
    });

    it('clamps Mar 31 to Apr 30 when April is picked', () => {
      const onAccept = vi.fn();
      render(
        <DatePicker__UNSTABLE
          date='2023-03-31T00:00:00.000Z'
          onAccept={onAccept}
        />
      );

      chooseMonth('March', 'April');

      expect(
        screen.getByRole('grid', { name: 'April 2023' })
      ).toBeInTheDocument();
      expect(selectedCell()).toHaveTextContent('30');
      expect(selectedCell()).toHaveAttribute(
        'aria-label',
        'Sunday, April 30, 2023'
      );

      clickOK();

      expect(onAccept).toHaveBeenCalledWith('2023-04-30');
    });
  });

  describe('ARIA grid', () => {
    it('names the grid after the displayed month and year', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);

      expect(screen.getByRole('grid')).toHaveAttribute(
        'aria-label',
        'October 2026'
      );
    });

    it('renders seven Sunday-first columnheaders', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);

      expect(
        screen
          .getAllByRole('columnheader')
          .map((header) => header.textContent)
      ).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S']);
    });

    it('makes weekday headers and day cells unselectable', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);

      expect(screen.getAllByRole('columnheader')[0]).toHaveClass('select-none');
      expect(gridcells()[0]).toHaveClass('select-none');
    });

    it('renders 42 gridcells in a six-week grid', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);

      expect(gridcells()).toHaveLength(42);
    });

    it('marks the selected in-month day with aria-selected and its label', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);
      const selected = selectedCell();

      expect(selected).toHaveTextContent('16');
      expect(selected).toHaveAttribute('aria-selected', 'true');
      expect(selected).toHaveAttribute(
        'aria-label',
        'Friday, October 16, 2026'
      );
    });

    it('puts exactly one gridcell in the tab order, the focused day', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);
      const cells = gridcells();
      const focused = focusedCell();

      expect(focused).toHaveAttribute('data-day', '16');
      expect(
        cells.filter((cell) => cell.tabIndex === 0)
      ).toHaveLength(1);
      for (const cell of cells) {
        if (cell !== focused) {
          expect(cell.tabIndex).toBe(-1);
        }
      }
    });
  });

  describe('keyboard navigation', () => {
    it('moves focus one day with ArrowRight and ArrowLeft', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);
      selectedCell().focus();

      pressKeyOnFocusedCell('ArrowRight');
      expect(focusedCell()).toHaveAttribute('data-day', '17');
      expect(document.activeElement).toBe(focusedCell());

      pressKeyOnFocusedCell('ArrowLeft');
      expect(focusedCell()).toHaveAttribute('data-day', '16');
      expect(document.activeElement).toBe(focusedCell());
    });

    it('moves focus a week with ArrowDown and ArrowUp', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);
      selectedCell().focus();

      pressKeyOnFocusedCell('ArrowDown');
      expect(focusedCell()).toHaveAttribute('data-day', '23');
      expect(document.activeElement).toBe(focusedCell());

      pressKeyOnFocusedCell('ArrowUp');
      expect(focusedCell()).toHaveAttribute('data-day', '16');
      expect(document.activeElement).toBe(focusedCell());
    });

    it('moves focus to Sunday with Home and Saturday with End', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);
      selectedCell().focus();

      pressKeyOnFocusedCell('Home');
      expect(focusedCell()).toHaveAttribute('data-day', '11');
      expect(document.activeElement).toBe(focusedCell());

      pressKeyOnFocusedCell('End');
      expect(focusedCell()).toHaveAttribute('data-day', '17');
      expect(document.activeElement).toBe(focusedCell());
    });

    it('moves to the next month with PageDown and clamps the day', () => {
      const onAccept = vi.fn();
      render(
        <DatePicker__UNSTABLE
          date='2023-01-31T00:00:00.000Z'
          onAccept={onAccept}
        />
      );
      selectedCell().focus();

      pressKeyOnFocusedCell('PageDown');

      expect(
        screen.getByRole('grid', { name: 'February 2023' })
      ).toBeInTheDocument();
      expect(focusedCell()).toHaveAttribute('data-day', '28');
      expect(document.activeElement).toBe(focusedCell());
      expect(selectedCell()).toHaveTextContent('28');

      clickOK();

      expect(onAccept).toHaveBeenCalledWith('2023-02-28');
    });

    it('moves to the previous month with PageUp and clamps the day', () => {
      render(<DatePicker__UNSTABLE date='2023-03-31T00:00:00.000Z' />);
      selectedCell().focus();

      pressKeyOnFocusedCell('PageUp');

      expect(
        screen.getByRole('grid', { name: 'February 2023' })
      ).toBeInTheDocument();
      expect(focusedCell()).toHaveAttribute('data-day', '28');
      expect(document.activeElement).toBe(focusedCell());
      expect(selectedCell()).toHaveTextContent('28');
    });

    it('moves to the previous year with Shift+PageUp and clamps Feb 29', () => {
      const onAccept = vi.fn();
      render(
        <DatePicker__UNSTABLE
          date='2024-02-29T00:00:00.000Z'
          onAccept={onAccept}
        />
      );
      selectedCell().focus();

      pressKeyOnFocusedCell('PageUp', { shiftKey: true });

      expect(
        screen.getByRole('grid', { name: 'February 2023' })
      ).toBeInTheDocument();
      expect(screen.getByRole('spinbutton')).toHaveValue(2023);
      expect(focusedCell()).toHaveAttribute('data-day', '28');
      expect(document.activeElement).toBe(focusedCell());
      expect(selectedCell()).toHaveTextContent('28');

      clickOK();

      expect(onAccept).toHaveBeenCalledWith('2023-02-28');
    });

    it('moves to the next year with Shift+PageDown and clamps Feb 29', () => {
      render(<DatePicker__UNSTABLE date='2024-02-29T00:00:00.000Z' />);
      selectedCell().focus();

      pressKeyOnFocusedCell('PageDown', { shiftKey: true });

      expect(
        screen.getByRole('grid', { name: 'February 2025' })
      ).toBeInTheDocument();
      expect(screen.getByRole('spinbutton')).toHaveValue(2025);
      expect(focusedCell()).toHaveAttribute('data-day', '28');
      expect(selectedCell()).toHaveTextContent('28');
    });

    it('keeps the selected day selected while only focus moves', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);
      selectedCell().focus();

      pressKeyOnFocusedCell('ArrowRight');

      expect(focusedCell()).toHaveAttribute('data-day', '17');
      expect(selectedCell()).toHaveAttribute('data-day', '16');
      expect(selectedCell()).toHaveAttribute('aria-selected', 'true');
    });

    it('commits the focused day on Enter and OK emits it', () => {
      const onAccept = vi.fn();
      render(
        <DatePicker__UNSTABLE date={OCTOBER_16} onAccept={onAccept} />
      );
      selectedCell().focus();

      pressKeyOnFocusedCell('ArrowRight');
      pressKeyOnFocusedCell('Enter');

      expect(selectedCell()).toHaveAttribute('data-day', '17');
      expect(selectedCell()).toHaveAttribute('aria-selected', 'true');

      clickOK();

      expect(onAccept).toHaveBeenCalledWith('2026-10-17');
    });

    it('commits the focused day on Space and OK emits it', () => {
      const onAccept = vi.fn();
      render(
        <DatePicker__UNSTABLE date={OCTOBER_16} onAccept={onAccept} />
      );
      selectedCell().focus();

      pressKeyOnFocusedCell('ArrowRight');
      pressKeyOnFocusedCell(' ', { code: 'Space' });

      expect(selectedCell()).toHaveAttribute('data-day', '17');
      expect(selectedCell()).toHaveAttribute('aria-selected', 'true');

      clickOK();

      expect(onAccept).toHaveBeenCalledWith('2026-10-17');
    });
  });

  describe('locale-aware headers', () => {
    const originalLang = document.documentElement.lang;

    afterEach(() => {
      document.documentElement.lang = originalLang;
    });

    it('renders Japanese weekday headers when document lang is ja-JP', () => {
      document.documentElement.lang = 'ja-JP';

      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);

      expect(
        screen
          .getAllByRole('columnheader')
          .map((header) => header.textContent)
      ).toEqual(['日', '月', '火', '水', '木', '金', '土']);
    });

    it('keeps the month Select on the reference English list', () => {
      document.documentElement.lang = 'ja-JP';

      render(<DatePicker__UNSTABLE date='2023-01-31T00:00:00.000Z' />);

      expect(
        screen.getByRole('button', { name: 'January' })
      ).toBeInTheDocument();

      fireEvent.mouseDown(screen.getByRole('button', { name: 'January' }));

      expect(
        screen.getAllByRole('option').map((option) => option.textContent)
      ).toEqual(months);
    });
  });

  describe('callbacks', () => {
    it('calls onCancel when Cancel is clicked', () => {
      const onCancel = vi.fn();
      render(
        <DatePicker__UNSTABLE date={OCTOBER_16} onCancel={onCancel} />
      );

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('disables OK without onAccept and Cancel without onCancel', () => {
      render(<DatePicker__UNSTABLE date={OCTOBER_16} />);

      expect(screen.getByRole('button', { name: 'OK' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    });

    it('enables both buttons when their callbacks are passed', () => {
      render(
        <DatePicker__UNSTABLE
          date={OCTOBER_16}
          onAccept={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByRole('button', { name: 'OK' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    });

    it('does not call onAccept when OK is disabled', () => {
      const onAccept = vi.fn();
      const { rerender } = render(
        <DatePicker__UNSTABLE date={OCTOBER_16} onAccept={onAccept} />
      );

      rerender(<DatePicker__UNSTABLE date={OCTOBER_16} />);
      expect(screen.getByRole('button', { name: 'OK' })).toBeDisabled();

      clickOK();

      expect(onAccept).not.toHaveBeenCalled();
    });
  });
});
