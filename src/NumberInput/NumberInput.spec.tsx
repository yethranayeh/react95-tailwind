// Ported in the Tailwind era: plain `render`, no ThemeProvider, no style rules.

import { fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { createRef, useState } from 'react';

import { NumberInput } from './NumberInput';

/** NumberInput with its own state, so controlled changes have somewhere to land. */
const ControlledNumberInput = ({
  onChange,
  initial = 0
}: {
  onChange?: (value: number) => void;
  initial?: number;
}) => {
  const [value, setValue] = useState(initial);

  return (
    <NumberInput
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
};

describe('<NumberInput />', () => {
  it('should call onChange on spin buttons click', () => {
    const handleChange = vi.fn();

    const { getByTestId } = render(
      <NumberInput onChange={handleChange} defaultValue={2} />
    );
    const spinButton = getByTestId('increment');
    fireEvent.click(spinButton);
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(3);
  });

  it('should call onChange on blur after keyboard input', () => {
    const handleChange = vi.fn();
    const { container } = render(
      <NumberInput onChange={handleChange} defaultValue={0} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    input.focus();
    fireEvent.change(input, { target: { value: '777' } });

    expect(handleChange).toHaveBeenCalledTimes(0);
    input.blur();

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(777);
  });

  // TODO: this test passes even tho it fails in real-life
  it('should not call onChange on blur, when clicked element is one of the spin buttons', () => {
    const handleChange = vi.fn();

    const { getByTestId, container } = render(
      <NumberInput onChange={handleChange} value={0} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');

    input.focus();
    fireEvent.keyDown(document.activeElement as HTMLInputElement, {
      key: '2'
    });
    fireEvent.click(incrementButton);
    expect(handleChange).toHaveBeenCalledTimes(1);
  });

  it('should give correct result after user changes input value and then clicks increment button', () => {
    const handleChange = vi.fn();
    const { container, getByTestId } = render(
      <NumberInput onChange={handleChange} defaultValue={0} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');

    fireEvent.change(input, { target: { value: '2' } });
    fireEvent.click(incrementButton);

    expect(handleChange).toHaveBeenCalledWith(3);
  });

  it('should reach max value', () => {
    const { getByTestId, container } = render(
      <NumberInput defaultValue={90} min={0} max={100} step={10} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');
    fireEvent.click(incrementButton);

    expect(input.value).toBe('100');
  });

  it('should reach min value', () => {
    const { getByTestId, container } = render(
      <NumberInput defaultValue={10} min={0} max={100} step={10} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const decrementButton = getByTestId('decrement');
    fireEvent.click(decrementButton);

    expect(input.value).toBe('0');
  });

  it('should clamp to min and max when stepping past them', () => {
    const handleChange = vi.fn();
    const { getByTestId, container } = render(
      <NumberInput onChange={handleChange} defaultValue={0} min={0} max={10} step={7} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');
    const decrementButton = getByTestId('decrement');

    fireEvent.click(incrementButton);
    expect(input.value).toBe('7');
    fireEvent.click(incrementButton);
    expect(input.value).toBe('10');

    fireEvent.click(decrementButton);
    fireEvent.click(decrementButton);
    expect(input.value).toBe('0');
    expect(handleChange).toHaveBeenLastCalledWith(0);
  });

  it('should support uncontrolled changes without a parent', () => {
    const handleChange = vi.fn();
    const { getByTestId, container } = render(
      <NumberInput onChange={handleChange} defaultValue={1} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');

    fireEvent.click(incrementButton);
    expect(input.value).toBe('2');

    input.focus();
    fireEvent.change(input, { target: { value: '9' } });
    input.blur();
    expect(handleChange).toHaveBeenLastCalledWith(9);
    expect(input.value).toBe('9');
  });

  it('should support controlled changes', () => {
    const handleChange = vi.fn();
    const { getByTestId, getByRole } = render(
      <ControlledNumberInput onChange={handleChange} initial={4} />
    );
    const input = getByRole('spinbutton') as HTMLInputElement;
    const incrementButton = getByTestId('increment');

    expect(input.value).toBe('4');
    fireEvent.click(incrementButton);

    expect(handleChange).toHaveBeenCalledWith(5);
    expect(input.value).toBe('5');
  });

  describe('prop: step', () => {
    it('should be 1 by default', () => {
      const { getByTestId, container } = render(<NumberInput defaultValue={0} />);
      const input = container.querySelector('input') as HTMLInputElement;
      const incrementButton = getByTestId('increment');
      fireEvent.click(incrementButton);

      expect(input.value).toBe('1');
    });

    it('should change value by specified step', () => {
      const { getByTestId, container } = render(
        <NumberInput defaultValue={10} step={3} />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const decrementButton = getByTestId('decrement');
      fireEvent.click(decrementButton);

      expect(input.value).toBe('7');
    });

    it('should handle decimal step', () => {
      const { getByTestId, container } = render(
        <NumberInput defaultValue={10} step={0.3} />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const decrementButton = getByTestId('decrement');
      fireEvent.click(decrementButton);

      expect(input.value).toBe('9.7');
    });
  });

  describe('prop: readOnly', () => {
    it('should disable the steppers but keep the value', () => {
      const { getByTestId, container } = render(
        <NumberInput defaultValue={5} readOnly />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const incrementButton = getByTestId('increment');
      const decrementButton = getByTestId('decrement');

      expect(incrementButton).toBeDisabled();
      expect(decrementButton).toBeDisabled();

      fireEvent.click(incrementButton);
      fireEvent.click(decrementButton);

      expect(input.value).toBe('5');
    });
  });

  describe('prop: disabled', () => {
    it('should render disabled', () => {
      const { getByTestId, container } = render(
        <NumberInput defaultValue={10} disabled />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const incrementButton = getByTestId('increment');
      const decrementButton = getByTestId('decrement');

      expect(input).toHaveAttribute('disabled');
      expect(incrementButton).toHaveAttribute('disabled');
      expect(decrementButton).toHaveAttribute('disabled');
    });

    it('should not react to button clicks', () => {
      const { getByTestId, container } = render(
        <NumberInput defaultValue={10} disabled />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const incrementButton = getByTestId('increment');
      const decrementButton = getByTestId('decrement');

      fireEvent.click(incrementButton);
      expect(input.value).toBe('10');

      fireEvent.click(decrementButton);
      expect(input.value).toBe('10');
    });
  });

  describe('prop: width', () => {
    it('should render component of specified width', () => {
      const { container } = render(
        <NumberInput defaultValue={10} disabled width={93} />
      );
      // Width is declared inline on the wrapper, like the reference, so jsdom
      // can read it without a Tailwind stylesheet.
      expect(
        getComputedStyle(container.firstElementChild as HTMLInputElement).width
      ).toBe('93px');
    });

    it('should handle %', () => {
      const { container } = render(
        <NumberInput defaultValue={10} disabled width='93%' />
      );
      expect(
        getComputedStyle(container.firstElementChild as HTMLInputElement).width
      ).toBe('93%');
    });
  });

  describe('ref', () => {
    it('should forwardRef to the native input', () => {
      const inputRef = createRef<HTMLInputElement>();
      const { container, unmount } = render(<NumberInput ref={inputRef} />);

      expect(inputRef.current).toBe(container.querySelector('input'));

      unmount();

      expect(inputRef.current).toBeNull();
    });
  });

  describe('stepper buttons', () => {
    it('should give both steppers accessible names and type button', () => {
      const { getByRole } = render(<NumberInput defaultValue={0} />);

      const increment = getByRole('button', { name: 'Increment value' });
      const decrement = getByRole('button', { name: 'Decrement value' });

      expect(increment).toHaveAttribute('type', 'button');
      expect(decrement).toHaveAttribute('type', 'button');
      expect(increment).toHaveAttribute('data-testid', 'increment');
      expect(decrement).toHaveAttribute('data-testid', 'decrement');
    });

    it('should not submit an enclosing form on click', async () => {
      const user = userEvent.setup();
      const handleSubmit = vi.fn();
      const { getByRole } = render(
        <form
          onSubmit={(event) => {
            event.preventDefault();
            handleSubmit();
          }}
        >
          <NumberInput defaultValue={1} />
        </form>
      );

      await user.click(getByRole('button', { name: 'Increment value' }));
      await user.click(getByRole('button', { name: 'Decrement value' }));

      expect(handleSubmit).not.toHaveBeenCalled();
    });
  });
});
