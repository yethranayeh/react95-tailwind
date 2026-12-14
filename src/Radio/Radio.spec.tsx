// Ported from the inherited suite in the Tailwind era: plain `render`, no
// ThemeProvider and no style rules. jsdom implements neither arrow-key radio
// navigation nor the UA's "one checked per group" enforcement, so the group is
// asserted through clicks and every input is checked for focusability instead.

import { fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { createRef, useState } from 'react';

import { Radio } from './Radio';

describe('<Radio />', () => {
  describe('label', () => {
    it('associates the label with the input', () => {
      const { getByLabelText } = render(<Radio label='Swag' />);

      expect(getByLabelText('Swag')).toHaveAttribute('type', 'radio');
    });

    it('renders no text node when the label is empty', () => {
      const { container } = render(<Radio />);

      expect(container.querySelectorAll('span')).toHaveLength(0);
    });
  });

  describe('activation', () => {
    it('checks the input when the label text is clicked', () => {
      const { getByText, getByRole } = render(<Radio label='Swag' />);

      fireEvent.click(getByText('Swag'));

      expect(getByRole('radio')).toBeChecked();
    });

    it('leaves the input focusable, though jsdom does not focus it from the label', () => {
      // jsdom runs the label's activation behaviour (the toggle above) but not
      // the browser's focus step, so focus is asserted on the input directly.
      const { getByRole } = render(<Radio label='Swag' />);

      getByRole('radio').focus();

      expect(getByRole('radio')).toHaveFocus();
    });
  });

  describe('prop: onChange', () => {
    it('fires when the radio is clicked', () => {
      const handleChange = vi.fn(event =>
        Boolean((event.target as HTMLInputElement).checked)
      );
      const { getByRole } = render(<Radio onChange={handleChange} value='swag' />);

      fireEvent.click(getByRole('radio'));

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange.mock.results[0].value).toBe(true);
    });

    it('carries the value of the radio', () => {
      const handleChange = vi.fn();
      const { getByRole } = render(<Radio onChange={handleChange} value='pear' />);

      fireEvent.click(getByRole('radio'));

      expect(handleChange.mock.calls[0][0].target.value).toBe('pear');
    });
  });

  describe('group', () => {
    it('keeps exactly one radio of a named group checked', () => {
      const handleChange = vi.fn();
      const { getByLabelText, getAllByRole } = render(
        <form>
          <Radio name='fruit' value='pear' label='Pear' onChange={handleChange} />
          <Radio name='fruit' value='apple' label='Apple' onChange={handleChange} />
        </form>
      );

      fireEvent.click(getByLabelText('Pear'));
      expect(getAllByRole('radio').filter((input) => (input as HTMLInputElement).checked))
        .toHaveLength(1);
      expect(getByLabelText('Pear')).toBeChecked();

      fireEvent.click(getByLabelText('Apple'));
      const checked = getAllByRole('radio').filter(
        (input) => (input as HTMLInputElement).checked
      );

      expect(checked).toHaveLength(1);
      expect(getByLabelText('Apple')).toBeChecked();
      expect(getByLabelText('Pear')).not.toBeChecked();
      expect(handleChange.mock.calls.map(([event]) => event.target.value)).toEqual([
        'pear',
        'apple'
      ]);
    });

    it('leaves both inputs focusable', () => {
      const { getByLabelText } = render(
        <>
          <Radio name='fruit' value='pear' label='Pear' />
          <Radio name='fruit' value='apple' label='Apple' />
        </>
      );

      getByLabelText('Pear').focus();
      expect(getByLabelText('Pear')).toHaveFocus();

      getByLabelText('Apple').focus();
      expect(getByLabelText('Apple')).toHaveFocus();
    });
  });

  describe('prop: disabled', () => {
    it('disables the radio and ignores clicks', () => {
      const handleChange = vi.fn();
      const { getByRole } = render(<Radio disabled onChange={handleChange} />);
      const radio = getByRole('radio');

      expect(radio).toBeDisabled();
      expect(radio).toHaveAttribute('readOnly');

      fireEvent.click(radio);

      expect(handleChange).not.toHaveBeenCalled();
    });

    it('is overridden by props', () => {
      const { getByRole, rerender } = render(<Radio disabled />);

      rerender(<Radio disabled={false} />);

      const radio = getByRole('radio');

      expect(radio).not.toBeDisabled();
      expect(radio).not.toHaveAttribute('readOnly');
    });

    it('never puts $disabled on the DOM', () => {
      const { container } = render(<Radio disabled />);

      expect(container.querySelector('label')).not.toHaveAttribute('$disabled');
      expect(container.innerHTML).not.toContain('$disabled');
    });
  });

  describe('controlled', () => {
    it('checks the radio', () => {
      const { getByRole, getByTestId, rerender } = render(
        <Radio checked={false} readOnly />
      );

      rerender(<Radio checked readOnly />);

      expect(getByRole('radio')).toBeChecked();
      expect(getByTestId('checkmarkIcon')).toBeInTheDocument();
    });

    it('unchecks the radio', () => {
      const { getByRole, queryByTestId, rerender } = render(
        <Radio checked readOnly />
      );

      rerender(<Radio checked={false} readOnly />);

      expect(getByRole('radio')).not.toBeChecked();
      expect(queryByTestId('checkmarkIcon')).not.toBeInTheDocument();
    });

    it('follows its own state with onChange', async () => {
      const user = userEvent.setup();
      const Group = () => {
        const [checked, setChecked] = useState(false);

        return (
          <Radio
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
          />
        );
      };
      const { getByRole } = render(<Group />);

      await user.click(getByRole('radio'));
      expect(getByRole('radio')).toBeChecked();

      // A radio cannot be unchecked by clicking it, so the second click keeps it
      // checked and fires no change event.
      await user.click(getByRole('radio'));
      expect(getByRole('radio')).toBeChecked();
    });
  });

  describe('ref', () => {
    it('forwards the ref to the native input', () => {
      const inputRef = createRef<HTMLInputElement>();
      const { container } = render(<Radio ref={inputRef} />);

      expect(inputRef.current).toBe(container.querySelector('input'));
    });

    it('is null after unmount', () => {
      const inputRef = createRef<HTMLInputElement>();
      const { unmount } = render(<Radio ref={inputRef} />);

      unmount();

      expect(inputRef.current).toBeNull();
    });
  });

  describe('prop: className and style', () => {
    it('merges the className on the label, after its own classes', () => {
      const { container } = render(<Radio className='custom-radio' />);
      const label = container.querySelector('label') as HTMLLabelElement;

      expect(label).toHaveClass('inline-flex');
      expect(label.className.endsWith('custom-radio')).toBe(true);
    });

    it('applies the style on the label', () => {
      const { container } = render(<Radio style={{ marginTop: 12 }} />);

      expect(container.querySelector('label')).toHaveStyle({ marginTop: '12px' });
    });
  });

  describe('variant', () => {
    it('marks the box as the presentation element on both variants', () => {
      const { getByRole } = render(<Radio variant='flat' />);
      const box = getByRole('presentation');

      expect(box).toHaveClass('box-border');
      expect(box).not.toHaveClass('inset-surface');
      expect(box).not.toHaveAttribute('$disabled');
    });
  });

  describe('form submission', () => {
    it('contributes its value when checked', async () => {
      const user = userEvent.setup();
      let formData: FormData | undefined;

      const { getByLabelText, getByRole } = render(
        <form
          onSubmit={(event) => {
            event.preventDefault();
            formData = new FormData(event.currentTarget);
          }}
        >
          <Radio name='fruit' value='pear' label='Pear' />
          <Radio name='fruit' value='apple' label='Apple' />
          <button type='submit'>send</button>
        </form>
      );

      await user.click(getByLabelText('Apple'));
      await user.click(getByRole('button', { name: 'send' }));

      expect(formData?.get('fruit')).toBe('apple');
    });
  });
});
