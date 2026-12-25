import React, {
  forwardRef,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import { Button } from '../Button/Button';
import { cn } from '../common/utils';
import { NumberInput } from '../NumberInput/NumberInput';
import { ScrollView } from '../ScrollView/ScrollView';
import { Select } from '../Select/Select';
import { Toolbar } from '../Toolbar/Toolbar';
import { Window, WindowContent, WindowHeader } from '../Window';

type DatePickerProps = {
  className?: string;
  date?: string;
  onAccept?: (chosenDate: string) => void;
  onCancel?: React.MouseEventHandler<HTMLButtonElement>;
  shadow?: boolean;
};

type DateState = {
  year: number;
  month: number;
  day: number;
  focusedDay: number;
};

const months = [
  { value: 0, label: 'January' },
  { value: 1, label: 'February' },
  { value: 2, label: 'March' },
  { value: 3, label: 'April' },
  { value: 4, label: 'May' },
  { value: 5, label: 'June' },
  { value: 6, label: 'July' },
  { value: 7, label: 'August' },
  { value: 8, label: 'September' },
  { value: 9, label: 'October' },
  { value: 10, label: 'November' },
  { value: 11, label: 'December' }
];

const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const ISO_DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})(?=$|[T ])/;

const dateItemClasses =
  'text-center h-[1.5em] leading-[1.5em] w-[14.28%] select-none';

function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, monthIndex: number) {
  if (monthIndex === 1 && isLeapYear(year)) return 29;
  return MONTH_LENGTHS[monthIndex];
}

/*
 * Pure Gregorian weekday index, 0 = Sunday. `setUTCFullYear` takes the year
 * literally (unlike `new Date(year, month, day)`, which maps 0-99 to 1900+),
 * and UTC has no DST transitions.
 */
function dayIndex(year: number, monthIndex: number, day: number) {
  const date = new Date(0);
  date.setUTCFullYear(year, monthIndex, day);
  date.setUTCHours(0, 0, 0, 0);
  return date.getUTCDay();
}

function isValidDate(year: number, monthIndex: number, day: number) {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(monthIndex) ||
    !Number.isInteger(day)
  ) {
    return false;
  }
  if (year < 1 || year > 9999) return false;
  if (monthIndex < 0 || monthIndex > 11) return false;
  return day >= 1 && day <= daysInMonth(year, monthIndex);
}

function formatISODate(year: number, monthIndex: number, day: number) {
  if (!isValidDate(year, monthIndex, day)) {
    throw new RangeError(
      `Invalid date state: ${year}-${monthIndex + 1}-${day} is not a calendar date`
    );
  }
  return [
    String(year).padStart(4, '0'),
    String(monthIndex + 1).padStart(2, '0'),
    String(day).padStart(2, '0')
  ].join('-');
}

/*
 * A UTC-noon date for Intl formatting. Built through `setUTCFullYear` so years
 * 0-99 are not shifted to 1900+; paired with `timeZone: 'UTC'` formatters.
 */
function utcDate(year: number, monthIndex: number, day: number) {
  const date = new Date(0);
  date.setUTCFullYear(year, monthIndex, day);
  date.setUTCHours(12, 0, 0, 0);
  return date;
}

/*
 * Strict ISO input parsing. `Date.parse` silently rolls over impossible dates
 * (`2023-02-31` becomes March 3), so the leading YYYY-MM-DD prefix is checked
 * against the Gregorian calendar before the string reaches `Date.parse`.
 */
function parseInitialDate(input: string) {
  const match = ISO_DATE_PREFIX.exec(input);
  if (match === null) {
    throw new RangeError(
      `Invalid date "${input}": expected a string starting with an ISO date (YYYY-MM-DD)`
    );
  }

  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1 || year > 9999) {
    throw new RangeError(
      `Invalid date "${input}": year must be between 0001 and 9999`
    );
  }
  if (monthNumber < 1 || monthNumber > 12) {
    throw new RangeError(
      `Invalid date "${input}": month must be between 01 and 12`
    );
  }

  const month = monthNumber - 1;
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) {
    throw new RangeError(
      `Invalid date "${input}": day must be between 01 and ${String(
        maxDay
      ).padStart(2, '0')}`
    );
  }

  const timestamp = Date.parse(input);
  if (Number.isNaN(timestamp)) {
    throw new RangeError(`Invalid date "${input}": could not be parsed`);
  }

  const parsed = new Date(timestamp);
  return {
    year: parsed.getUTCFullYear(),
    month: parsed.getUTCMonth(),
    day: parsed.getUTCDate()
  };
}

function resolveLocale() {
  if (typeof document !== 'undefined') {
    const lang = document.documentElement.lang.trim();
    if (lang !== '') return lang;
  }
  return 'en-US';
}

const DatePicker = forwardRef<HTMLDivElement, DatePickerProps>(
  (
    {
      className,
      date: initialDate = new Date().toISOString(),
      onAccept,
      onCancel,
      shadow = true
    },
    ref
  ) => {
    const [dateState, setDateState] = useState<DateState>(() => {
      const parsed = parseInitialDate(initialDate);
      return { ...parsed, focusedDay: parsed.day };
    });
    const { year, month, day, focusedDay } = dateState;

    const gridRef = useRef<HTMLDivElement>(null);
    const pendingFocusRef = useRef<number | null>(null);

    const locale = resolveLocale();

    const formatters = useMemo(() => {
      const narrowWeekday = new Intl.DateTimeFormat(locale, {
        weekday: 'narrow',
        timeZone: 'UTC'
      });
      const gridLabel = new Intl.DateTimeFormat(locale, {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
      });
      const dayLabel = new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC'
      });
      return { narrowWeekday, gridLabel, dayLabel };
    }, [locale]);

    const weekDayLabels = useMemo(() => {
      // Seven consecutive days starting on a Sunday, in Sunday-first order.
      const firstSunday = 1 - dayIndex(2023, 0, 1);
      return Array.from({ length: 7 }, (_, index) =>
        formatters.narrowWeekday.format(
          utcDate(2023, 0, firstSunday + index)
        )
      );
    }, [formatters]);

    const handleMonthSelect = useCallback(
      ({ value: monthSelected }: { value: number }) => {
        setDateState(currentDate => {
          const maxDay = daysInMonth(currentDate.year, monthSelected);
          return {
            ...currentDate,
            month: monthSelected,
            day: Math.min(currentDate.day, maxDay),
            focusedDay: Math.min(currentDate.focusedDay, maxDay)
          };
        });
      },
      []
    );

    const handleYearSelect = useCallback((yearSelected: number) => {
      /*
       * NumberInput hands back NaN for a cleared field and any number the user
       * types, so ignore anything that is not an in-range integer year.
       */
      if (
        !Number.isInteger(yearSelected) ||
        yearSelected < 1 ||
        yearSelected > 9999
      ) {
        return;
      }
      setDateState(currentDate => {
        const maxDay = daysInMonth(yearSelected, currentDate.month);
        return {
          ...currentDate,
          year: yearSelected,
          day: Math.min(currentDate.day, maxDay),
          focusedDay: Math.min(currentDate.focusedDay, maxDay)
        };
      });
    }, []);

    const handleDaySelect = useCallback((daySelected: number) => {
      pendingFocusRef.current = daySelected;
      setDateState(currentDate => ({
        ...currentDate,
        day: daySelected,
        focusedDay: daySelected
      }));
    }, []);

    const handleAccept = useCallback(() => {
      onAccept?.(formatISODate(year, month, day));
    }, [day, month, onAccept, year]);

    const handleCellKeyDown = useCallback(
      (event: React.KeyboardEvent<HTMLDivElement>, dayNumber: number) => {
        const { key, shiftKey } = event;
        const daysNumber = daysInMonth(year, month);

        const moveFocusTo = (nextDay: number) => {
          event.preventDefault();
          const clamped = Math.min(Math.max(nextDay, 1), daysNumber);
          pendingFocusRef.current = clamped;
          setDateState(currentDate => ({
            ...currentDate,
            focusedDay: clamped
          }));
        };

        if (key === 'ArrowLeft') {
          moveFocusTo(dayNumber - 1);
          return;
        }
        if (key === 'ArrowRight') {
          moveFocusTo(dayNumber + 1);
          return;
        }
        if (key === 'ArrowUp') {
          moveFocusTo(dayNumber - 7);
          return;
        }
        if (key === 'ArrowDown') {
          moveFocusTo(dayNumber + 7);
          return;
        }
        if (key === 'Home') {
          moveFocusTo(dayNumber - dayIndex(year, month, dayNumber));
          return;
        }
        if (key === 'End') {
          moveFocusTo(dayNumber + (6 - dayIndex(year, month, dayNumber)));
          return;
        }
        if (key === 'PageUp' || key === 'PageDown') {
          event.preventDefault();
          const delta = key === 'PageDown' ? 1 : -1;
          let targetYear = year;
          let targetMonth = month;
          if (shiftKey) {
            targetYear += delta;
          } else {
            targetMonth += delta;
            if (targetMonth < 0) {
              targetMonth = 11;
              targetYear -= 1;
            } else if (targetMonth > 11) {
              targetMonth = 0;
              targetYear += 1;
            }
          }
          if (targetYear < 1 || targetYear > 9999) return;

          const maxDay = daysInMonth(targetYear, targetMonth);
          const nextFocusedDay = Math.min(dayNumber, maxDay);
          pendingFocusRef.current = nextFocusedDay;
          setDateState(currentDate => ({
            year: targetYear,
            month: targetMonth,
            day: Math.min(currentDate.day, maxDay),
            focusedDay: nextFocusedDay
          }));
          return;
        }
        if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
          event.preventDefault();
          pendingFocusRef.current = dayNumber;
          setDateState(currentDate => ({
            ...currentDate,
            day: dayNumber,
            focusedDay: dayNumber
          }));
        }
      },
      [month, year]
    );

    useLayoutEffect(() => {
      const targetDay = pendingFocusRef.current;
      if (targetDay === null) return;
      pendingFocusRef.current = null;
      const cell = gridRef.current?.querySelector<HTMLElement>(
        `[data-day="${targetDay}"]`
      );
      cell?.focus();
    });

    const firstDayIndex = dayIndex(year, month, 1);
    const daysNumber = daysInMonth(year, month);

    const weeks = Array.from({ length: 6 }, (_, weekIndex) => {
      const cells = Array.from({ length: 7 }, (_, weekDayIndex) => {
        const index = weekIndex * 7 + weekDayIndex;
        const dayNumber = index - firstDayIndex + 1;

        if (dayNumber < 1 || dayNumber > daysNumber) {
          return (
            <div
              key={weekDayIndex}
              role='gridcell'
              aria-disabled='true'
              className={dateItemClasses}
            />
          );
        }

        const isSelected = dayNumber === day;
        const isFocused = dayNumber === focusedDay;

        return (
          <div
            key={weekDayIndex}
            role='gridcell'
            aria-selected={isSelected ? 'true' : undefined}
            aria-label={formatters.dayLabel.format(
              utcDate(year, month, dayNumber)
            )}
            data-day={dayNumber}
            tabIndex={isFocused ? 0 : -1}
            className={cn(dateItemClasses, 'focus-visible:focus-outline')}
            onClick={() => {
              handleDaySelect(dayNumber);
            }}
            onKeyDown={event => {
              handleCellKeyDown(event, dayNumber);
            }}
          >
            <span
              aria-hidden='true'
              className={cn(
                'cursor-pointer',
                isSelected
                  ? 'bg-hover-background text-canvas-text-invert'
                  : 'text-canvas-text hover:border-2 hover:border-dashed hover:border-material-dark'
              )}
            >
              {dayNumber}
            </span>
          </div>
        );
      });

      return (
        <div key={weekIndex} role='row' className='contents'>
          {cells}
        </div>
      );
    });

    return (
      <Window
        className={className}
        ref={ref}
        shadow={shadow}
        style={{ margin: 20 }}
      >
        <WindowHeader>
          <span role='img' aria-label='📆'>
            📆
          </span>
          Date
        </WindowHeader>
        <WindowContent>
          <Toolbar noPadding style={{ justifyContent: 'space-between' }}>
            <Select
              options={months}
              value={month}
              onChange={handleMonthSelect}
              width={128}
              menuMaxHeight={200}
            />
            <NumberInput value={year} onChange={handleYearSelect} width={100} />
          </Toolbar>
          <ScrollView className='w-[234px] my-4 bg-canvas'>
            <div
              ref={gridRef}
              role='grid'
              aria-label={formatters.gridLabel.format(utcDate(year, month, 1))}
              className='contents'
            >
              <div
                role='row'
                className='flex bg-material-dark text-[#dfe0e3]'
              >
                {weekDayLabels.map((label, index) => (
                  <div
                    key={index}
                    role='columnheader'
                    className={dateItemClasses}
                  >
                    {label}
                  </div>
                ))}
              </div>
              <div role='rowgroup' className='flex flex-wrap'>
                {weeks}
              </div>
            </div>
          </ScrollView>
          <Toolbar noPadding style={{ justifyContent: 'space-between' }}>
            <Button fullWidth onClick={onCancel} disabled={!onCancel}>
              Cancel
            </Button>
            <Button
              fullWidth
              onClick={onAccept ? handleAccept : undefined}
              disabled={!onAccept}
            >
              OK
            </Button>
          </Toolbar>
        </WindowContent>
      </Window>
    );
  }
);

DatePicker.displayName = 'DatePicker';

// eslint-disable-next-line camelcase
export { DatePicker as DatePicker__UNSTABLE, DatePickerProps };
