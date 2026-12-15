// Ported in the Tailwind era: plain `render`, no ThemeProvider, no style rules.

import { fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { createRef, useState } from 'react';

import { ColorInput } from './ColorInput';

function rgb2hex(str: string) {
  const rgb = str.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
  function hex(x: string) {
    return `0${parseInt(x, 10).toString(16)}`.slice(-2);
  }
  return rgb ? `#${hex(rgb[1])}${hex(rgb[2])}${hex(rgb[3])}` : '';
}

const ControlledColorInput = ({
  onChange,
  initial = '#112233'
}: {
  onChange?: (value: string) => void;
  initial?: string;
}) => {
  const [value, setValue] = useState(initial);

  return (
    <ColorInput
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        onChange?.(event.target.value);
      }}
    />
  );
};

describe('<ColorInput />', () => {
  it('should call handlers', () => {
    const color = '#f0f0dd';
    const onChange = vi.fn();
    const { container } = render(<ColorInput onChange={onChange} />);
    const input = container.querySelector(`[type="color"]`) as HTMLInputElement;
    fireEvent.change(input, { target: { value: color } });
    expect(onChange).toBeCalledTimes(1);
  });

  it('should properly pass value to input element', () => {
    const color = '#f0f0dd';
    const { container } = render(<ColorInput value={color} />);
    const input = container.querySelector(`[type="color"]`) as HTMLInputElement;

    expect(input.value).toBe(color);
  });

  it('should fall back to the default colour', () => {
    const { container } = render(<ColorInput />);
    const input = container.querySelector(`[type="color"]`) as HTMLInputElement;

    expect(input.value).toBe('#008080');
  });

  it('should display current color', () => {
    const color = '#f0f0dd';
    const { getByRole } = render(<ColorInput value={color} />);
    const colorPreview = getByRole('presentation');
    const displayedColor = window.getComputedStyle(
      colorPreview,
      null
    ).background;

    const displayedColorHex = rgb2hex(displayedColor);
    expect(displayedColorHex).toBe(color);
  });

  it('should update an uncontrolled value and preview', () => {
    const onChange = vi.fn();
    const { container, getByRole } = render(
      <ColorInput defaultValue='#112233' onChange={onChange} />
    );
    const input = container.querySelector(`[type="color"]`) as HTMLInputElement;
    const preview = getByRole('presentation');

    fireEvent.change(input, { target: { value: '#445566' } });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('#445566');
    expect(rgb2hex(window.getComputedStyle(preview).background)).toBe('#445566');
  });

  it('should update a controlled value and preview', () => {
    const handled = vi.fn();
    const { container, getByRole } = render(
      <ControlledColorInput onChange={handled} initial='#112233' />
    );
    const input = container.querySelector(`[type="color"]`) as HTMLInputElement;
    const preview = getByRole('presentation');

    fireEvent.change(input, { target: { value: '#445566' } });

    expect(handled).toHaveBeenCalledWith('#445566');
    expect(input.value).toBe('#445566');
    expect(rgb2hex(window.getComputedStyle(preview).background)).toBe('#445566');
  });

  it('should keep the preview and input focus-ring identity hooks', () => {
    const { container, getByRole } = render(<ColorInput />);
    const input = container.querySelector(`[type="color"]`);

    expect(input).toHaveClass('colorinput-field');
    expect(getByRole('presentation')).toHaveClass('colorinput-preview');
  });

  describe('accessibility', () => {
    it('should expose one tab stop with the default accessible name', async () => {
      const user = userEvent.setup();
      const { container } = render(<ColorInput />);
      const input = container.querySelector(`[type="color"]`) as HTMLInputElement;
      const trigger = input.parentElement as HTMLElement;

      expect(trigger.tagName).toBe('DIV');
      expect(trigger).not.toHaveAttribute('tabindex');
      expect(trigger).not.toHaveAttribute('role');
      expect(container.querySelectorAll('button, [tabindex]')).toHaveLength(0);
      expect(input).toHaveAttribute('aria-label', 'Color');

      await user.tab();
      expect(input).toHaveFocus();

      await user.tab();
      expect(input).not.toHaveFocus();
    });

    it('should let a caller aria-label win', () => {
      const { container } = render(<ColorInput aria-label='Pick a color' />);
      const input = container.querySelector(`[type="color"]`);

      expect(input).toHaveAttribute('aria-label', 'Pick a color');
    });

    it('should let a caller aria-labelledby win without adding a default label', () => {
      const { container } = render(<ColorInput aria-labelledby='color-label' />);
      const input = container.querySelector(`[type="color"]`);

      expect(input).toHaveAttribute('aria-labelledby', 'color-label');
      expect(input).not.toHaveAttribute('aria-label');
    });
  });

  describe('StyledColorInput contract', () => {
    it('should forward className, style and data-* to the native input', () => {
      const { getByTestId, container } = render(
        <ColorInput
          className='custom-color'
          style={{ opacity: 0.4 }}
          data-testid='color-field'
          data-custom='marker'
        />
      );
      const input = getByTestId('color-field');
      const trigger = container.firstElementChild as HTMLElement;

      expect(input.tagName).toBe('INPUT');
      expect(input).toHaveAttribute('type', 'color');
      expect(input).toHaveClass('custom-color');
      expect(input).toHaveAttribute('data-custom', 'marker');
      expect(input).toHaveStyle({ opacity: '0.4' });

      expect(trigger).not.toBe(input);
      expect(trigger).not.toHaveClass('custom-color');
      expect(trigger).not.toHaveAttribute('data-custom');
      expect(trigger).not.toHaveAttribute('data-testid');
    });
  });

  describe('prop: disabled', () => {
    it('should render a disabled, read-only input', () => {
      const { container } = render(<ColorInput disabled />);
      const input = container.querySelector(`[type="color"]`);

      expect(input).toBeDisabled();
      expect(input).toHaveAttribute('readOnly');
    });

    it('should be overridden by props', () => {
      const { container, rerender } = render(<ColorInput disabled />);
      rerender(<ColorInput disabled={false} />);
      const input = container.querySelector(`[type="color"]`);

      expect(input).not.toBeDisabled();
      expect(input).not.toHaveAttribute('readOnly');
    });
  });

  describe('ref', () => {
    it('should forwardRef to the native input', () => {
      const inputRef = createRef<HTMLInputElement>();
      const { container, unmount } = render(<ColorInput ref={inputRef} />);

      expect(inputRef.current).toBe(container.querySelector('input'));

      unmount();

      expect(inputRef.current).toBeNull();
    });
  });
});
