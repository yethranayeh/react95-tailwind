// Ported from the inherited suite in the Tailwind era: plain `render`, no
// ThemeProvider and no style rules. Every assertion about the reference's
// emitted CSS became a DOM, class or behaviour one, and the rules with no
// equivalent (a painted value) are gone.
//
// Two jsdom gaps are bridged below, each where it is bridged: the positioning
// engine is mocked so no layout code runs, and the popover API is polyfilled so
// the dropdown is not `display: none`. R95-7 owns the real behaviour of both in
// a browser.

import { fireEvent, render } from '@testing-library/react';
import React, { createRef, useState } from 'react';

import { Touch } from '../../test/utils';
import { noOp } from '../common/utils';

import { Select } from './Select';
import { SelectOption, SelectRef } from './Select.types';

const mocks = vi.hoisted(() => {
  const cleanup = vi.fn();
  const position = vi.fn(() => cleanup);

  return { cleanup, position };
});

vi.mock('@ui-sdk/core', () => ({ position: mocks.position }));

const options: SelectOption<number>[] = [
  { label: 'ten', value: 10 },
  { label: 'twenty', value: 20 },
  { label: 'thirty', value: 30 }
];

/** The hidden input the component keeps for form participation. */
const hiddenInput = (container: HTMLElement) =>
  container.querySelector('input') as HTMLInputElement;

/** The dropdown's anchor: the wrapper the trigger and the list both live in. */
const anchorOf = (trigger: HTMLElement) => trigger.parentElement as HTMLElement;

/** Opens the list the way a user does, and returns the trigger. */
const openWithMouse = (trigger: HTMLElement) => {
  fireEvent.mouseDown(trigger);

  return trigger;
};

/** Picks an option the way the mouse does: hover activates, click selects. */
const clickOption = (option: HTMLElement) => {
  fireEvent.mouseEnter(option);
  fireEvent.mouseDown(option);
  fireEvent.click(option);
};

/*
 * jsdom 31 applies the UA rule `[popover]:not(:popover-open) { display: none }`
 * and ships no popover API, so the dropdown would stay `display: none`: out of
 * the accessibility tree, and an option could not take focus, which is what the
 * keyboard model is made of. These two methods are the browser's, reduced to
 * what jsdom can show — the element leaves `display: none` while it is showing —
 * so the cases below keep their meaning. They are added, never replaced, and
 * removed again afterwards.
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

describe('<Select />', () => {
  beforeEach(() => {
    mocks.position.mockClear();
    mocks.cleanup.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('element and mount', () => {
    it('mounts with a hidden input holding String(defaultValue)', () => {
      const { container } = render(
        <Select defaultValue={10} options={options} />
      );
      const input = hiddenInput(container);

      expect(input.value).toBe('10');
      expect(input).toHaveAttribute('type', 'hidden');
      expect(input).toHaveAttribute('value', '10');
    });

    it('renders the trigger as a div, with the icon inside the dropdown button', () => {
      const { getByRole, getByTestId } = render(
        <Select defaultValue={10} options={options} />
      );

      // the trigger is a role=button on a div: it owns the keyboard model, and
      // the visible "button" is a span-based decoration
      expect(getByRole('button').tagName).toBe('DIV');
      expect(getByTestId('select-button').tagName).not.toBe('BUTTON');
      expect(getByTestId('select-button').firstChild).toHaveAttribute(
        'data-testid',
        'select-icon'
      );
      // the decoration is out of the tab order and out of the accessibility tree
      expect(getByTestId('select-button')).toHaveAttribute('tabindex', '-1');
      expect(getByTestId('select-button')).toHaveAttribute(
        'aria-hidden',
        'true'
      );
    });

    it('is a tab stop at tabIndex 0 when enabled', () => {
      // the reference's positive `1` is deliberately gone: it jumped the queue
      const { getByRole } = render(<Select defaultValue={10} options={options} />);

      expect(getByRole('button')).toHaveAttribute('tabindex', '0');
    });

    it('leaves the tab order when disabled or readOnly', () => {
      const { getAllByRole } = render(
        <>
          <Select disabled defaultValue={10} options={options} />
          <Select readOnly defaultValue={10} options={options} />
        </>
      );

      for (const trigger of getAllByRole('button')) {
        expect(trigger).not.toHaveAttribute('tabindex');
        expect(trigger.tabIndex).toBe(-1);
      }
    });

    it('ignores null entries in options', () => {
      const { getAllByRole } = render(
        <Select
          defaultValue={10}
          onOpen={noOp}
          open
          options={[...options, null]}
        />
      );

      expect(getAllByRole('option')).toHaveLength(3);
    });

    it('merges className last on the wrapper, and puts style and width there', () => {
      const { getByRole } = render(
        <Select
          className='custom-select'
          defaultValue={10}
          options={options}
          style={{ marginTop: 12 }}
          width={200}
        />
      );
      const wrapper = anchorOf(getByRole('button'));

      expect(wrapper.className.endsWith('custom-select')).toBe(true);
      expect(wrapper).toHaveStyle({ marginTop: '12px', width: '200px' });
      // the wrapper's own flags paint it; neither reaches the DOM
      expect(wrapper).not.toHaveAttribute('disabled');
      expect(wrapper).not.toHaveAttribute('shadow');
    });

    it('spreads its remaining props onto the trigger', () => {
      const { getByRole } = render(
        <Select data-test='SelectDisplay' defaultValue={10} options={options} />
      );

      expect(getByRole('button')).toHaveAttribute('data-test', 'SelectDisplay');
    });

    it('paints the disabled wrapper and keeps the enabled one on the canvas', () => {
      const { getAllByRole } = render(
        <>
          <Select defaultValue={10} options={options} />
          <Select disabled defaultValue={10} options={options} />
        </>
      );
      const [enabled, disabled] = getAllByRole('button');

      expect(anchorOf(enabled)).toHaveClass('bg-canvas', 'cursor-pointer');
      expect(anchorOf(disabled)).toHaveClass('bg-material');
      expect(anchorOf(disabled)).not.toHaveClass('bg-canvas');
    });
  });

  describe('prop: defaultValue (uncontrolled)', () => {
    it('shows the label of defaultValue and holds its value', () => {
      const { container, getByRole } = render(
        <Select defaultValue={20} options={options} />
      );

      expect(getByRole('button')).toHaveTextContent('twenty');
      expect(hiddenInput(container).value).toBe('20');
    });

    it('falls back to the first option', () => {
      const { container, getByRole } = render(<Select options={options} />);

      expect(getByRole('button')).toHaveTextContent('ten');
      expect(hiddenInput(container).value).toBe('10');
    });

    it('selects an option on click, updates itself and reports it', () => {
      const onChange = vi.fn();
      const { container, getAllByRole, getByRole } = render(
        <Select defaultValue={10} onChange={onChange} options={options} />
      );

      openWithMouse(getByRole('button'));
      clickOption(getAllByRole('option')[2]);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(options[2], {
        fromEvent: expect.anything()
      });
      expect(getByRole('button')).toHaveTextContent('thirty');
      expect(hiddenInput(container).value).toBe('30');
    });

    it('does not report the option that is already selected', () => {
      const onChange = vi.fn();
      const { getAllByRole, getByRole } = render(
        <Select defaultValue={10} onChange={onChange} options={options} />
      );

      openWithMouse(getByRole('button'));
      clickOption(getAllByRole('option')[0]);

      expect(onChange).not.toHaveBeenCalled();
      expect(getByRole('button')).toHaveTextContent('ten');
    });

    it('accepts an object value and labels the trigger with it', () => {
      const value = {};

      const { getByRole } = render(
        <Select
          defaultValue={value}
          onOpen={noOp}
          open
          options={[...options, { label: 'object-label', value }]}
        />
      );

      expect(getByRole('button')).toHaveTextContent('object-label');
    });
  });

  describe('prop: value (controlled)', () => {
    it('renders the given value and reports a pick without applying it', () => {
      const onChange = vi.fn();
      const { container, getAllByRole, getByRole } = render(
        <Select onChange={onChange} options={options} value={10} />
      );

      openWithMouse(getByRole('button'));
      clickOption(getAllByRole('option')[1]);

      expect(onChange).toHaveBeenCalledWith(options[1], {
        fromEvent: expect.anything()
      });
      // the consumer owns the value: the trigger and the input do not move
      expect(getByRole('button')).toHaveTextContent('ten');
      expect(hiddenInput(container).value).toBe('10');
    });

    it('follows a consumer that stores the value', () => {
      const Consumer = () => {
        const [value, setValue] = useState(10);

        return (
          <Select
            onChange={(option) => setValue(option.value)}
            options={options}
            value={value}
          />
        );
      };
      const { getAllByRole, getByRole } = render(<Consumer />);

      openWithMouse(getByRole('button'));
      clickOption(getAllByRole('option')[2]);

      expect(getByRole('button')).toHaveTextContent('thirty');
    });

    it('takes a generic object value and reports the picked one', () => {
      const first = { id: 1 };
      const second = { id: 2 };
      const objectOptions: SelectOption<{ id: number }>[] = [
        { label: 'one', value: first },
        { label: 'two', value: second }
      ];
      const onChange = vi.fn();
      const { getAllByRole, getByRole } = render(
        <Select onChange={onChange} options={objectOptions} value={first} />
      );

      expect(getByRole('button')).toHaveTextContent('one');

      openWithMouse(getByRole('button'));
      clickOption(getAllByRole('option')[1]);

      expect(onChange).toHaveBeenCalledWith(objectOptions[1], {
        fromEvent: expect.anything()
      });
      expect(getByRole('button')).toHaveTextContent('one');
    });

    it('marks only the option that matches the value', () => {
      const { getAllByRole } = render(
        <Select defaultValue={20} onOpen={noOp} open options={options} />
      );
      const [ten, twenty, thirty] = getAllByRole('option');

      expect(ten).not.toHaveAttribute('aria-selected');
      expect(twenty).toHaveAttribute('aria-selected', 'true');
      expect(thirty).not.toHaveAttribute('aria-selected');
    });

    it('matches an object value by identity, not by shape', () => {
      const first = { id: 1 };
      const second = { id: 1 };
      const { getAllByRole } = render(
        <Select
          defaultValue={first}
          onOpen={noOp}
          open
          options={[
            { label: 'first', value: first },
            { label: 'second', value: second }
          ]}
        />
      );
      const [firstOption, secondOption] = getAllByRole('option');

      expect(firstOption).toHaveAttribute('aria-selected', 'true');
      expect(secondOption).not.toHaveAttribute('aria-selected');
    });
  });
  describe('prop: open (controlled)', () => {
    it('is open when it starts true, and the list is a manual popover', () => {
      const { getByRole } = render(
        <Select onOpen={noOp} open options={options} />
      );
      const listbox = getByRole('listbox');

      expect(listbox).toBeVisible();
      expect(listbox).toHaveAttribute('popover', 'manual');
    });

    it('asks the consumer to open, and stays closed until it agrees', () => {
      const onOpen = vi.fn();
      const { getByRole, queryByRole } = render(
        <Select onOpen={onOpen} open={false} options={options} />
      );

      expect(queryByRole('listbox')).not.toBeInTheDocument();

      fireEvent.mouseDown(getByRole('button'));

      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(onOpen).toHaveBeenCalledWith({
        fromEvent: expect.objectContaining({ type: 'mousedown' })
      });
      // `open` is controlled: reporting the intent does not change it
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('asks the consumer to close, and stays open until it agrees', () => {
      const onClose = vi.fn();
      const { getByRole } = render(
        <Select onClose={onClose} onOpen={noOp} open options={options} />
      );

      fireEvent.mouseDown(getByRole('button'));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(getByRole('listbox')).toBeVisible();
    });

    it('opens and closes through a consumer that stores the state', () => {
      const Consumer = () => {
        const [open, setOpen] = useState(false);

        return (
          <Select
            onClose={() => setOpen(false)}
            onOpen={() => setOpen(true)}
            open={open}
            options={options}
          />
        );
      };
      const { getByRole, queryByRole } = render(<Consumer />);
      const trigger = getByRole('button');

      fireEvent.mouseDown(trigger);
      expect(getByRole('listbox')).toBeVisible();

      fireEvent.keyDown(getByRole('listbox'), { code: 'Escape' });
      expect(queryByRole('listbox')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });

    it('is warning-free when the consumer wires open, onOpen and onClose', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(noOp);

      render(<Select onClose={noOp} onOpen={noOp} open options={options} />);

      expect(warn).not.toHaveBeenCalled();
    });

    it('warns when open is controlled without onOpen', () => {
      // the reimplemented uncontrolled warning: `open` cannot change on its own
      const warn = vi.spyOn(console, 'warn').mockImplementation(noOp);

      render(<Select open options={options} />);

      expect(warn).toHaveBeenCalled();
      expect(String(warn.mock.calls[0][0])).toContain('`onOpen`');
    });

    it('opens only with the left mouse button', () => {
      const { getByRole, queryByRole } = render(
        <Select defaultValue={10} options={options} />
      );
      const trigger = getByRole('button');

      fireEvent.mouseDown(trigger, { button: 1 });
      expect(queryByRole('listbox')).not.toBeInTheDocument();

      fireEvent.mouseDown(trigger, { button: 2 });
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('toggles closed on a second mousedown', () => {
      const { getByRole, queryByRole } = render(
        <Select options={options} />
      );
      const trigger = getByRole('button');

      openWithMouse(trigger);
      expect(getByRole('listbox')).toBeVisible();

      openWithMouse(trigger);
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('prop: menuMaxHeight', () => {
    it('caps the list height and lets it scroll', () => {
      const { getByRole } = render(
        <Select
          defaultValue={10}
          menuMaxHeight={220}
          onOpen={noOp}
          open
          options={options}
        />
      );

      expect(getByRole('listbox')).toHaveStyle({
        maxHeight: '220px',
        overflow: 'auto'
      });
    });
  });

  describe('prop: formatDisplay', () => {
    it('formats the trigger label but not the options', () => {
      const formatDisplay = (option: SelectOption<number>) =>
        `0b${Number(option.value).toString(2)}`;
      const { getAllByRole, getByRole } = render(
        <Select
          formatDisplay={formatDisplay}
          onOpen={noOp}
          open
          options={[{ label: '2', value: 2 }]}
        />
      );

      expect(getByRole('button')).toHaveTextContent('0b10');
      expect(getAllByRole('option')[0]).toHaveTextContent('2');
      expect(getAllByRole('option')[0]).not.toHaveTextContent('0b10');
    });
  });

  describe('form participation', () => {
    it('submits name -> String(value) from its hidden input', () => {
      let submitted: FormData | undefined;
      const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        submitted = new FormData(event.currentTarget);
      };
      const { container, getAllByRole, getByRole } = render(
        <form onSubmit={onSubmit}>
          <Select defaultValue={20} name='size' options={options} />
        </form>
      );

      fireEvent.submit(getByRole('button').closest('form') as HTMLFormElement);
      expect(submitted?.get('size')).toBe('20');

      openWithMouse(getByRole('button'));
      clickOption(getAllByRole('option')[2]);
      fireEvent.submit(getByRole('button').closest('form') as HTMLFormElement);

      expect(submitted?.get('size')).toBe('30');
      expect(hiddenInput(container).value).toBe('30');
    });

    it('lets inputProps take over the hidden input, after the component', () => {
      const { container, getByTestId } = render(
        <Select
          defaultValue={10}
          inputProps={{
            'data-testid': 'SelectInput',
            name: 'override',
            value: 'fixed'
          }}
          name='size'
          options={options}
        />
      );
      const input = hiddenInput(container);

      expect(getByTestId('SelectInput')).toBe(input);
      expect(input.tagName).toBe('INPUT');
      // the spread is last, so it wins over the component's own attributes:
      // the component sets `name` and `value`, the consumer's win
      expect(input).toHaveAttribute('name', 'override');
      expect(input.value).toBe('fixed');
      expect(input).toHaveAttribute('type', 'hidden');
    });
  });

  describe('prop: ref', () => {
    it('exposes the hidden input as node and String(value) as value', () => {
      const ref = createRef<SelectRef>();
      const { container } = render(
        <Select defaultValue={20} options={options} ref={ref} />
      );

      expect(ref.current?.node).toBe(hiddenInput(container));
      expect(ref.current?.value).toBe('20');
    });

    it('focuses the trigger imperatively', () => {
      const ref = createRef<SelectRef>();
      const { getByRole } = render(
        <Select defaultValue={10} options={options} ref={ref} />
      );

      ref.current?.focus();

      expect(getByRole('button')).toHaveFocus();
    });

    it('tracks the selection in value', () => {
      const ref = createRef<SelectRef>();
      const { getAllByRole, getByRole } = render(
        <Select defaultValue={10} options={options} ref={ref} />
      );

      openWithMouse(getByRole('button'));
      clickOption(getAllByRole('option')[2]);

      expect(ref.current?.value).toBe('30');
      expect(typeof ref.current?.value).toBe('string');
    });
  });

  describe('prop: disabled', () => {
    it('marks the trigger aria-disabled and drops its tab stop', () => {
      const { getByRole } = render(
        <Select defaultValue={10} disabled options={options} />
      );
      const trigger = getByRole('button');

      expect(trigger).toHaveAttribute('aria-disabled', 'true');
      expect(trigger).not.toHaveAttribute('tabindex');
    });

    it('does not open, select or take focus on mousedown', () => {
      const onChange = vi.fn();
      const { getByRole, queryByRole } = render(
        <Select
          defaultValue={10}
          disabled
          onChange={onChange}
          options={options}
        />
      );
      const trigger = getByRole('button');

      fireEvent.mouseDown(trigger);

      expect(queryByRole('listbox')).not.toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
      expect(trigger).not.toHaveFocus();
    });

    it('opens nothing from the keyboard', () => {
      const { getByRole, queryByRole } = render(
        <Select defaultValue={10} disabled options={options} />
      );
      const trigger = getByRole('button');

      fireEvent.keyDown(trigger, { code: 'ArrowDown' });

      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it("passes a consumer's onMouseDown through instead of its own", () => {
      const onMouseDown = vi.fn();
      const { getByRole } = render(
        <Select disabled onMouseDown={onMouseDown} options={options} />
      );

      fireEvent.mouseDown(getByRole('button'));

      expect(onMouseDown).toHaveBeenCalledTimes(1);
    });
  });

  describe('prop: readOnly', () => {
    it('does not open from the mouse or the keyboard, and never reports', () => {
      const onChange = vi.fn();
      const { getByRole, queryByRole } = render(
        <Select
          defaultValue={10}
          onChange={onChange}
          options={options}
          readOnly
        />
      );
      const trigger = getByRole('button');

      // a readOnly select has no tab stop, so a tabbing user cannot reach the
      // handler either
      trigger.focus();
      expect(trigger).not.toHaveFocus();

      fireEvent.keyDown(trigger, { code: 'ArrowDown' });
      expect(queryByRole('listbox')).not.toBeInTheDocument();

      fireEvent.mouseDown(trigger);
      expect(queryByRole('listbox')).not.toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
      // `aria-disabled` follows `disabled` only, so readOnly is "not disabled"
      expect(trigger).toHaveAttribute('aria-disabled', 'false');
    });
  });

  describe('keyboard: opening', () => {
    it.each(['Space', 'ArrowUp', 'ArrowDown', 'Home', 'End'])(
      'opens on %s from the trigger and keeps it open on keyup',
      (code) => {
        const { getByRole } = render(
          <Select defaultValue='' options={[{ label: 'none', value: '' }]} />
        );
        const trigger = getByRole('button');

        trigger.focus();
        fireEvent.keyDown(trigger, { code });

        expect(getByRole('listbox')).toBeVisible();

        fireEvent.keyUp(trigger, { code });

        expect(getByRole('listbox')).toBeVisible();
      }
    );
  });

  describe('keyboard: closing and selecting', () => {
    it('closes on Escape, reports it and returns focus to the trigger', () => {
      const onClose = vi.fn();
      const { getAllByRole, getByRole, queryByRole } = render(
        <Select defaultValue={10} onClose={onClose} options={options} />
      );
      const trigger = getByRole('button');

      openWithMouse(trigger);
      fireEvent.keyDown(getByRole('listbox'), { code: 'ArrowDown' });
      expect(getAllByRole('option')[1]).toHaveFocus();

      fireEvent.keyDown(getByRole('listbox'), { code: 'Escape' });

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(queryByRole('listbox')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });

    it.each(['Enter', 'Space', 'Tab'])(
      'selects the active option on %s, closes and keeps focus on the trigger',
      (code) => {
        const onClose = vi.fn();
        const onKeyDown = vi.fn();
        const { container, getByRole, queryByRole } = render(
          // eslint-disable-next-line jsx-a11y/no-static-element-interactions
          <div onKeyDown={onKeyDown}>
            <Select defaultValue={10} onClose={onClose} options={options} />
          </div>
        );
        const trigger = getByRole('button');

        openWithMouse(trigger);
        fireEvent.keyDown(getByRole('listbox'), { code: 'ArrowDown' });

        fireEvent.keyDown(getByRole('listbox'), { code });

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(queryByRole('listbox')).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();
        expect(hiddenInput(container).value).toBe('20');
        expect(onKeyDown).toHaveBeenCalledWith(
          expect.objectContaining({ defaultPrevented: true })
        );
      }
    );

    it('closes on Shift+Tab without preventing the default or moving focus', () => {
      const onKeyDown = vi.fn();
      const { getByRole, queryByRole } = render(
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div onKeyDown={onKeyDown}>
          <Select defaultValue={10} options={options} />
        </div>
      );
      const trigger = getByRole('button');

      openWithMouse(trigger);
      fireEvent.keyDown(getByRole('listbox'), { code: 'Tab', shiftKey: true });

      expect(queryByRole('listbox')).not.toBeInTheDocument();
      // the browser owns the move backwards; the component only closes
      expect(trigger).not.toHaveFocus();
      expect(onKeyDown).toHaveBeenCalledWith(
        expect.objectContaining({ defaultPrevented: false })
      );
    });

    it('passes Enter, Escape, Tab and Shift+Tab through when closed', () => {
      const onKeyDown = vi.fn();
      const { getByRole } = render(
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div onKeyDown={onKeyDown}>
          <Select defaultValue={10} options={options} />
        </div>
      );
      const trigger = getByRole('button');

      for (const eventOptions of [
        { code: 'Enter' },
        { code: 'Escape' },
        { code: 'Tab' },
        { code: 'Tab', shiftKey: true }
      ]) {
        fireEvent.keyDown(trigger, eventOptions);

        expect(onKeyDown).toHaveBeenCalledWith(
          expect.objectContaining({ defaultPrevented: false })
        );
      }
    });

    it('leaves presses with a modifier key to the consumer', () => {
      const onKeyDown = vi.fn();
      const { getByRole } = render(
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div onKeyDown={onKeyDown}>
          <Select defaultValue={10} options={options} />
        </div>
      );
      const trigger = getByRole('button');

      trigger.focus();

      // the letter would otherwise typeahead: a shortcut is not a search
      for (const modifier of [
        { altKey: true },
        { ctrlKey: true },
        { metaKey: true },
        { shiftKey: true }
      ]) {
        fireEvent.keyDown(trigger, { ...modifier, code: 'KeyT' });

        expect(trigger).toHaveTextContent('ten');
        expect(onKeyDown).toHaveBeenCalledWith(
          expect.objectContaining({ defaultPrevented: false })
        );
      }

      expect(onKeyDown).toHaveBeenCalledTimes(4);
    });
  });

  describe('keyboard: moving', () => {
    it('moves the active option with ArrowDown, ArrowUp, End and Home', () => {
      const { getAllByRole, getByRole } = render(
        <Select defaultValue={10} options={options} />
      );

      openWithMouse(getByRole('button'));

      // opening activates the selected option
      expect(getAllByRole('option')[0]).toHaveFocus();

      fireEvent.keyDown(getByRole('listbox'), { code: 'ArrowDown' });
      expect(getAllByRole('option')[1]).toHaveFocus();

      fireEvent.keyDown(getByRole('listbox'), { code: 'ArrowUp' });
      expect(getAllByRole('option')[0]).toHaveFocus();

      fireEvent.keyDown(getByRole('listbox'), { code: 'End' });
      expect(getAllByRole('option')[2]).toHaveFocus();

      fireEvent.keyDown(getByRole('listbox'), { code: 'Home' });
      expect(getAllByRole('option')[0]).toHaveFocus();
    });

    it('reaches the first and last option with Home and End from an open, unselected list', () => {
      const { getAllByRole, getByRole } = render(
        <Select defaultValue={20} options={options} />
      );

      openWithMouse(getByRole('button'));
      fireEvent.keyDown(getByRole('listbox'), { code: 'Home' });
      expect(getAllByRole('option')[0]).toHaveFocus();

      fireEvent.keyDown(getByRole('listbox'), { code: 'End' });
      expect(getAllByRole('option')[2]).toHaveFocus();
    });

    it('paints the active option with the hover pair', () => {
      const { getAllByRole, getByRole } = render(
        <Select defaultValue={10} options={options} />
      );

      openWithMouse(getByRole('button'));
      fireEvent.keyDown(getByRole('listbox'), { code: 'ArrowDown' });

      expect(getAllByRole('option')[1]).toHaveClass(
        'bg-hover-background',
        'text-canvas-text-invert'
      );
      expect(getAllByRole('option')[0]).not.toHaveClass('bg-hover-background');
    });
  });

  describe('keyboard: typeahead', () => {
    it('cycles through the options on a repeated letter', () => {
      const { getAllByRole, getByRole } = render(
        <Select defaultValue={10} options={options} />
      );

      openWithMouse(getByRole('button'));

      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      expect(getAllByRole('option')[0]).toHaveFocus();

      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      expect(getAllByRole('option')[1]).toHaveFocus();

      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      expect(getAllByRole('option')[2]).toHaveFocus();

      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      expect(getAllByRole('option')[0]).toHaveFocus();
    });

    it('selects as it cycles while the list is closed', () => {
      const { container, getByRole } = render(
        <Select defaultValue={10} options={options} />
      );
      const trigger = getByRole('button');

      fireEvent.focus(trigger);

      fireEvent.keyDown(trigger, { code: 'KeyT' });
      fireEvent.keyDown(trigger, { code: 'KeyT' });
      expect(trigger).toHaveTextContent('twenty');
      expect(hiddenInput(container).value).toBe('20');

      fireEvent.keyDown(trigger, { code: 'KeyT' });
      expect(trigger).toHaveTextContent('thirty');

      fireEvent.keyDown(trigger, { code: 'KeyT' });
      expect(trigger).toHaveTextContent('ten');
    });

    it('starts a new search when a different letter follows a cycle', () => {
      const { getAllByRole, getByRole } = render(
        <Select defaultValue={10} options={options} />
      );

      openWithMouse(getByRole('button'));

      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      expect(getAllByRole('option')[1]).toHaveFocus();

      // "TH" is not a cycle: it searches the accumulator and lands on thirty
      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyH' });
      expect(getAllByRole('option')[2]).toHaveFocus();
    });

    it('continues as a multi-character prefix search after a single letter', () => {
      const { getAllByRole, getByRole } = render(
        <Select defaultValue={10} options={options} />
      );

      openWithMouse(getByRole('button'));

      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      expect(getAllByRole('option')[0]).toHaveFocus();

      // "TW" reaches twenty; "T" alone stayed on ten
      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyW' });
      expect(getAllByRole('option')[1]).toHaveFocus();
    });

    it('cycles again after a search reset the accumulator to one letter', () => {
      const { getAllByRole, getByRole } = render(
        <Select defaultValue={10} options={options} />
      );

      openWithMouse(getByRole('button'));

      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      expect(getAllByRole('option')[0]).toHaveFocus();

      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyH' });
      expect(getAllByRole('option')[2]).toHaveFocus();

      // "THT" matches nothing, so the search falls back to "T": ten
      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      expect(getAllByRole('option')[0]).toHaveFocus();

      // and the fallback left a single letter, so the next "T" cycles
      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      expect(getAllByRole('option')[1]).toHaveFocus();
    });

    it('resets the accumulator after the delay', () => {
      vi.useFakeTimers();

      const { getAllByRole, getByRole } = render(
        <Select defaultValue={10} options={options} />
      );

      openWithMouse(getByRole('button'));

      for (const code of ['KeyT', 'KeyH', 'KeyI', 'KeyR']) {
        fireEvent.keyDown(getByRole('listbox'), { code });
      }
      expect(getAllByRole('option')[2]).toHaveFocus();

      vi.runAllTimers();

      fireEvent.keyDown(getByRole('listbox'), { code: 'KeyT' });
      expect(getAllByRole('option')[0]).toHaveFocus();
    });

    it('keeps the typed letters away from the consumer', () => {
      const onKeyDown = vi.fn();
      const { getByRole } = render(
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div onKeyDown={onKeyDown}>
          <Select defaultValue={10} options={options} />
        </div>
      );
      const trigger = getByRole('button');

      trigger.focus();
      fireEvent.keyDown(trigger, { code: 'KeyT' });

      expect(onKeyDown).not.toHaveBeenCalled();
    });
  });
  describe('focus and blur', () => {
    it('passes the blur event through when the menu is closed', () => {
      const onBlur = vi.fn();
      const { getByRole } = render(
        <Select
          defaultValue={10}
          onBlur={onBlur}
          options={[{ label: 'ten', value: 10 }]}
        />
      );
      const trigger = getByRole('button');

      fireEvent.focus(trigger);
      fireEvent.blur(trigger);

      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('ignores onBlur while the menu opens', () => {
      // mousedown focuses the trigger while the click moves focus to an option,
      // so the trigger is blurred immediately; that is not the user leaving
      const onBlur = vi.fn();
      const { getAllByRole, getByRole, queryByRole } = render(
        <Select
          defaultValue={10}
          onBlur={onBlur}
          onMouseDown={(event) => {
            // certain platforms focus on mousedown
            if (event.defaultPrevented === false) {
              event.currentTarget.focus();
            }
          }}
          options={[
            { label: 'ten', value: 10 },
            { label: 'none', value: 0 }
          ]}
        />
      );

      fireEvent.mouseDown(getByRole('button'));

      expect(onBlur).toHaveBeenCalledTimes(0);
      expect(getByRole('listbox')).toBeVisible();

      const option = getAllByRole('option')[0];
      fireEvent.mouseDown(option);
      fireEvent.click(option);

      expect(onBlur).toHaveBeenCalledTimes(0);
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('prop: onClose, onFocus, onKeyDown, onOpen', () => {
    it('passes their events through', () => {
      const handler = vi.fn();
      const { getByRole, getByText } = render(
        <>
          <Select
            defaultValue={10}
            onClose={handler}
            onFocus={handler}
            onKeyDown={handler}
            onOpen={handler}
            options={options}
          />
          <div>outside</div>
        </>
      );
      const trigger = getByRole('button');

      fireEvent.focus(trigger);
      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'focus' })
      );
      handler.mockClear();

      fireEvent.keyDown(trigger);
      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'keydown' })
      );
      handler.mockClear();

      fireEvent.mouseDown(trigger);
      expect(handler).toHaveBeenCalledWith({
        fromEvent: expect.objectContaining({ type: 'mousedown' })
      });
      handler.mockClear();

      fireEvent.mouseDown(getByText('outside'));
      expect(handler).toHaveBeenCalledWith({
        fromEvent: expect.objectContaining({ type: 'mousedown' })
      });
    });
  });

  describe('outside dismissal', () => {
    it('closes on a document mousedown outside, without stealing focus', () => {
      const onClose = vi.fn();
      const { getAllByRole, getByRole, getByText, queryByRole } = render(
        <div>
          <Select defaultValue={10} onClose={onClose} options={options} />
          <div>outside</div>
        </div>
      );
      const trigger = getByRole('button');

      openWithMouse(trigger);
      fireEvent.keyDown(getByRole('listbox'), { code: 'ArrowDown' });
      expect(getAllByRole('option')[1]).toHaveFocus();

      fireEvent.mouseDown(getByText('outside'));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(queryByRole('listbox')).not.toBeInTheDocument();
      // the click belongs to whatever was clicked: the trigger must not steal it
      expect(trigger).not.toHaveFocus();
    });

    it('stays open on a mousedown inside the dropdown', () => {
      const onClose = vi.fn();
      const { getAllByRole, getByRole } = render(
        <Select defaultValue={10} onClose={onClose} options={options} />
      );

      openWithMouse(getByRole('button'));

      const option = getAllByRole('option')[2];
      fireEvent.mouseDown(option);

      expect(onClose).not.toHaveBeenCalled();
      expect(getByRole('listbox')).toBeVisible();

      // and the click that follows still selects
      clickOption(option);
      expect(getByRole('button')).toHaveTextContent('thirty');
    });

    it('listens only while it is open', () => {
      const onClose = vi.fn();
      const { getByRole, getByText } = render(
        <div>
          <Select defaultValue={10} onClose={onClose} options={options} />
          <div>outside</div>
        </div>
      );

      fireEvent.mouseDown(getByText('outside'));

      expect(onClose).not.toHaveBeenCalled();
      expect(getByRole('button')).not.toHaveFocus();
    });
  });

  describe('touch selection', () => {
    it('opens, selects, closes and returns focus from a tap sequence', () => {
      const onChange = vi.fn();
      const { getAllByRole, getByRole, queryByRole } = render(
        <Select defaultValue={10} onChange={onChange} options={options} />
      );
      const trigger = getByRole('button');

      // a tap is touchstart/touchend, then the mouse events the browser
      // synthesizes from it, ending in a click
      expect(() =>
        fireEvent.touchStart(trigger, { touches: [new Touch({ identifier: 1 })] })
      ).not.toThrow();

      expect(queryByRole('listbox')).not.toBeInTheDocument();

      fireEvent.mouseDown(trigger);
      expect(getByRole('listbox')).toBeVisible();

      const target = getAllByRole('option')[2];
      // the browser hovers the tapped option before the synthesized mousedown
      fireEvent.mouseEnter(target);
      fireEvent.mouseDown(target, { button: 0 });
      fireEvent.click(target);

      expect(onChange).toHaveBeenCalledWith(options[2], {
        fromEvent: expect.anything()
      });
      expect(queryByRole('listbox')).not.toBeInTheDocument();
      expect(trigger).toHaveTextContent('thirty');
      expect(trigger).toHaveFocus();
    });

    it('is inert on touchstart; the synthesized mousedown is what opens', () => {
      const { getByRole, queryByRole } = render(
        <Select defaultValue={10} options={options} />
      );
      const trigger = getByRole('button');

      fireEvent.touchStart(trigger, { touches: [new Touch({ identifier: 1 })] });

      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('does not treat a tap on the already selected option as a change', () => {
      const onChange = vi.fn();
      const { getAllByRole, getByRole, queryByRole } = render(
        <Select defaultValue={10} onChange={onChange} options={options} />
      );
      const trigger = getByRole('button');

      fireEvent.touchStart(trigger, { touches: [new Touch({ identifier: 1 })] });
      fireEvent.mouseDown(trigger);

      const target = getAllByRole('option')[0];
      fireEvent.mouseEnter(target);
      fireEvent.mouseDown(target, { button: 0 });
      fireEvent.click(target);

      expect(onChange).not.toHaveBeenCalled();
      expect(queryByRole('listbox')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });
  });

  describe('positioning', () => {
    it('asks the engine for nothing while it is closed', () => {
      const { getByRole } = render(<Select defaultValue={10} options={options} />);

      expect(getByRole('button')).toBeInTheDocument();
      expect(mocks.position).not.toHaveBeenCalled();
    });

    it('places the open listbox under the wrapper, aligned to its start', () => {
      const { getByRole } = render(<Select defaultValue={10} options={options} />);
      const trigger = getByRole('button');

      openWithMouse(trigger);

      const listbox = getByRole('listbox');

      expect(mocks.position).toHaveBeenCalledTimes(1);
      expect(mocks.position).toHaveBeenCalledWith(
        anchorOf(trigger),
        listbox,
        { align: 'start', side: 'bottom', sideOffset: 2 }
      );
      expect(listbox).toHaveAttribute('popover', 'manual');
    });

    it('runs the returned cleanup on close and again on unmount', () => {
      const { getByRole, unmount } = render(
        <Select defaultValue={10} options={options} />
      );
      const trigger = getByRole('button');

      openWithMouse(trigger);
      expect(mocks.cleanup).not.toHaveBeenCalled();

      // toggling closed removes the list, which stops the engine
      openWithMouse(trigger);
      expect(mocks.cleanup).toHaveBeenCalledTimes(1);

      // reopening starts a second run, and unmounting stops that one too
      openWithMouse(trigger);
      expect(mocks.position).toHaveBeenCalledTimes(2);

      unmount();

      expect(mocks.cleanup).toHaveBeenCalledTimes(2);
    });
  });

  describe('accessibility', () => {
    it('sets aria-expanded true while the listbox is displayed', () => {
      const { getByRole } = render(
        <Select defaultValue='' onOpen={noOp} open options={options} />
      );

      expect(getByRole('button')).toHaveAttribute('aria-expanded', 'true');
    });

    it("sets aria-expanded false when the listbox isn't displayed", () => {
      const { getByRole } = render(<Select defaultValue='' options={options} />);

      expect(getByRole('button')).toHaveAttribute('aria-expanded', 'false');
    });

    it('indicates that activating the trigger displays a listbox', () => {
      const { getByRole } = render(<Select defaultValue='' options={options} />);

      expect(getByRole('button')).toHaveAttribute('aria-haspopup', 'listbox');
    });

    it('owns the open listbox by its id, and owns nothing while closed', () => {
      const { getByRole } = render(
        <Select defaultValue='' options={options} />
      );
      const trigger = getByRole('button');

      expect(trigger).not.toHaveAttribute('aria-owns');

      fireEvent.mouseDown(trigger);

      const listbox = getByRole('listbox');

      expect(listbox.id).not.toBe('');
      expect(trigger).toHaveAttribute('aria-owns', listbox.id);
    });

    it('renders a visible element with listbox behavior', () => {
      const { getByRole } = render(
        <Select defaultValue='' onOpen={noOp} open options={options} />
      );

      expect(getByRole('listbox')).toBeVisible();
    });

    it('makes the listbox focusable', () => {
      const { getByRole } = render(
        <Select defaultValue='' onOpen={noOp} open options={options} />
      );
      const listbox = getByRole('listbox');

      listbox.focus();

      expect(listbox).toHaveFocus();
    });

    it('identifies each selectable element containing an option', () => {
      const { getAllByRole } = render(
        <Select defaultValue='' onOpen={noOp} open options={options} />
      );
      const rendered = getAllByRole('option');

      expect(rendered[0]).toHaveTextContent('ten');
      expect(rendered[1]).toHaveTextContent('twenty');
      expect(rendered[2]).toHaveTextContent('thirty');
      // each option names its own value, for consumers that read the DOM
      expect(rendered[0]).toHaveAttribute('data-value', '10');
      expect(rendered[1]).toHaveAttribute('data-value', '20');
    });

    it('indicates the selected option', () => {
      const { getAllByRole } = render(
        <Select defaultValue={20} onOpen={noOp} open options={options} />
      );

      expect(getAllByRole('option')[1]).toHaveAttribute(
        'aria-selected',
        'true'
      );
    });

    it('falls back to its content for the accessible name when it has none', () => {
      const { getByRole } = render(<Select defaultValue='' />);

      expect(getByRole('button')).not.toHaveAttribute('aria-labelledby');
    });

    it('is labelled by the element it points at', () => {
      const { getAllByRole } = render(
        <>
          <span id='select-1-label'>Chose first option:</span>
          <Select
            aria-labelledby='select-1-label'
            defaultValue=''
            id='select-1'
            name='select'
          />
          <span id='select-2-label'>Chose second option:</span>
          <Select
            aria-labelledby='select-2-label'
            defaultValue=''
            id='select-2'
            name='select'
          />
        </>
      );
      const triggers = getAllByRole('button');

      expect(triggers[0]).toHaveAttribute('aria-labelledby', 'select-1-label');
      expect(triggers[1]).toHaveAttribute('aria-labelledby', 'select-2-label');
      expect(triggers[0]).toHaveAccessibleName('Chose first option:');
      expect(triggers[1]).toHaveAccessibleName('Chose second option:');
    });

    it('still accepts the deprecated labelId as the labelling fallback', () => {
      const { getByRole } = render(
        <>
          <span id='legacy-label'>Chose:</span>
          <Select defaultValue='' labelId='legacy-label' />
        </>
      );

      expect(getByRole('button')).toHaveAttribute(
        'aria-labelledby',
        'legacy-label'
      );
    });
  });
});
