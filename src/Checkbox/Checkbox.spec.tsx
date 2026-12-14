// Ported from the inherited suite in the Tailwind era: plain `render`, no
// ThemeProvider and no style rules.

import { fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { createRef, useState } from 'react';

import { Checkbox } from './Checkbox';

describe('<Checkbox />', () => {
  describe('label', () => {
    it('associates the label with the input', () => {
      const { getByLabelText } = render(<Checkbox label='Swag' />);

      expect(getByLabelText('Swag')).toHaveAttribute('type', 'checkbox');
    });

    it('renders no text node when the label is empty', () => {
      const { container } = render(<Checkbox />);

      expect(container.querySelectorAll('span')).toHaveLength(0);
    });
  });

  describe('activation', () => {
    it('checks the input when the label text is clicked', () => {
      const { getByText, getByRole } = render(<Checkbox label='Swag' />);

      fireEvent.click(getByText('Swag'));

      expect(getByRole('checkbox')).toBeChecked();
    });

    it('leaves the input focusable, though jsdom does not focus it from the label', () => {
      // jsdom runs the label's activation behaviour (the toggle above) but not
      // the browser's focus step, so focus is asserted on the input directly.
      const { getByRole } = render(<Checkbox label='Swag' />);

      getByRole('checkbox').focus();

      expect(getByRole('checkbox')).toHaveFocus();
    });
  });

  describe('prop: onChange', () => {
    it('fires when uncontrolled', () => {
      const handleChange = vi.fn(event =>
        Boolean((event.target as HTMLInputElement).checked)
      );
      const { getByRole } = render(<Checkbox onChange={handleChange} />);

      fireEvent.click(getByRole('checkbox'));

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange.mock.results[0].value).toBe(true);
    });

    it('fires when controlled, with the inverted state', () => {
      const handleChange = vi.fn(event =>
        Boolean((event.target as HTMLInputElement).checked)
      );
      const { getByRole } = render(
        <Checkbox checked onChange={handleChange} />
      );

      fireEvent.click(getByRole('checkbox'));

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange.mock.results[0].value).toBe(false);
    });
  });

  describe('prop: disabled', () => {
    it('disables the checkbox and ignores clicks', () => {
      const handleChange = vi.fn();
      const { getByRole } = render(
        <Checkbox disabled onChange={handleChange} />
      );
      const checkbox = getByRole('checkbox');

      expect(checkbox).toBeDisabled();
      expect(checkbox).toHaveAttribute('readOnly');

      fireEvent.click(checkbox);

      expect(handleChange).not.toHaveBeenCalled();
    });

    it('is overridden by props', () => {
      const { getByRole, rerender } = render(<Checkbox disabled />);

      rerender(<Checkbox disabled={false} />);

      const checkbox = getByRole('checkbox');

      expect(checkbox).not.toBeDisabled();
      expect(checkbox).not.toHaveAttribute('readOnly');
    });

    it('never puts $disabled on the DOM', () => {
      const { container } = render(<Checkbox disabled />);

      expect(container.querySelector('label')).not.toHaveAttribute('$disabled');
      expect(container.innerHTML).not.toContain('$disabled');
    });
  });

  describe('controlled', () => {
    it('checks the checkbox', () => {
      const { getByRole, getByTestId, rerender } = render(
        <Checkbox checked={false} readOnly />
      );

      rerender(<Checkbox checked readOnly />);

      expect(getByRole('checkbox')).toBeChecked();
      expect(getByTestId('checkmarkIcon')).toBeInTheDocument();
    });

    it('unchecks the checkbox', () => {
      const { getByRole, queryByTestId, rerender } = render(
        <Checkbox checked readOnly />
      );

      rerender(<Checkbox checked={false} readOnly />);

      expect(getByRole('checkbox')).not.toBeChecked();
      expect(queryByTestId('checkmarkIcon')).not.toBeInTheDocument();
    });

    it('follows its own state with onChange', async () => {
      const user = userEvent.setup();
      const Controlled = () => {
        const [checked, setChecked] = useState(false);

        return (
          <Checkbox
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
          />
        );
      };
      const { getByRole } = render(<Controlled />);

      await user.click(getByRole('checkbox'));
      expect(getByRole('checkbox')).toBeChecked();

      await user.click(getByRole('checkbox'));
      expect(getByRole('checkbox')).not.toBeChecked();
    });
  });

  describe('uncontrolled', () => {
    it('starts from defaultChecked and toggles both ways', () => {
      const { getByRole } = render(<Checkbox defaultChecked />);
      const checkbox = getByRole('checkbox');

      expect(checkbox).toBeChecked();

      fireEvent.click(checkbox);
      expect(checkbox).not.toBeChecked();

      fireEvent.click(checkbox);
      expect(checkbox).toBeChecked();
    });
  });

  describe('prop: indeterminate', () => {
    it('sets the native DOM property, never the attribute', () => {
      const { getByRole } = render(<Checkbox indeterminate />);
      const checkbox = getByRole('checkbox') as HTMLInputElement;

      expect(checkbox.indeterminate).toBe(true);
      expect(checkbox).toHaveAttribute('data-indeterminate', 'true');
      expect(checkbox).not.toHaveAttribute('indeterminate');
      expect(getByRole('presentation').firstChild).toHaveAttribute(
        'data-testid',
        'indeterminateIcon'
      );
    });

    it('replaces the checkmark while checked', () => {
      const { getByRole, getByTestId } = render(<Checkbox checked indeterminate />);

      expect(getByRole('checkbox')).toHaveAttribute('data-indeterminate', 'true');
      expect(getByTestId('indeterminateIcon')).toBeInTheDocument();
    });

    it('toggles the property and the icon both ways', () => {
      const { getByRole, getByTestId, queryByTestId, rerender } = render(
        <Checkbox checked indeterminate />
      );

      rerender(<Checkbox checked indeterminate={false} />);
      const checkbox = getByRole('checkbox') as HTMLInputElement;

      expect(checkbox.indeterminate).toBe(false);
      expect(checkbox).toHaveAttribute('data-indeterminate', 'false');
      expect(queryByTestId('indeterminateIcon')).not.toBeInTheDocument();
      expect(getByTestId('checkmarkIcon')).toBeInTheDocument();

      rerender(<Checkbox checked indeterminate />);

      expect(checkbox.indeterminate).toBe(true);
      expect(checkbox).toHaveAttribute('data-indeterminate', 'true');
      expect(getByTestId('indeterminateIcon')).toBeInTheDocument();
    });
  });

  describe('ref', () => {
    it('forwards the ref to the native input', () => {
      const inputRef = createRef<HTMLInputElement>();
      const { container } = render(<Checkbox ref={inputRef} />);

      expect(inputRef.current).toBe(container.querySelector('input'));
    });

    it('is null after unmount', () => {
      const inputRef = createRef<HTMLInputElement>();
      const { unmount } = render(<Checkbox ref={inputRef} />);

      unmount();

      expect(inputRef.current).toBeNull();
    });
  });

  describe('prop: className and style', () => {
    it('merges the className on the label, after its own classes', () => {
      const { container } = render(<Checkbox className='custom-checkbox' />);
      const label = container.querySelector('label') as HTMLLabelElement;

      expect(label).toHaveClass('inline-flex');
      expect(label.className.endsWith('custom-checkbox')).toBe(true);
    });

    it('applies the style on the label', () => {
      const { container } = render(<Checkbox style={{ marginTop: 12 }} />);

      expect(container.querySelector('label')).toHaveStyle({ marginTop: '12px' });
    });
  });

  describe('variant', () => {
    it('renders the flat box without the inset bevel', () => {
      const { getByRole } = render(<Checkbox variant='flat' />);
      const box = getByRole('presentation');

      expect(box).toHaveClass('w-4');
      expect(box).not.toHaveClass('inset-surface');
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
          <Checkbox name='agree' value='yes' label='Agree' />
          <button type='submit'>send</button>
        </form>
      );

      expect(formData).toBeUndefined();

      await user.click(getByLabelText('Agree'));
      await user.click(getByRole('button', { name: 'send' }));

      expect(formData?.get('agree')).toBe('yes');
    });
  });
});
