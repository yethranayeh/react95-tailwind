// Ported from the Material-UI derived suite (https://github.com/mui-org/material-ui)
// in the Tailwind era: plain `render`, no ThemeProvider, no style rules.

import { fireEvent, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { createRef, useState } from 'react';

import { TextInput } from './TextInput';

/** Single-line field with its own state, so typing has somewhere to land. */
const ControlledInput = ({ onChange }: { onChange?: (value: string) => void }) => {
  const [value, setValue] = useState('');

  return (
    <TextInput
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        onChange?.(event.target.value);
      }}
    />
  );
};

/** The same, on the textarea branch. */
const ControlledTextarea = ({ onChange }: { onChange?: (value: string) => void }) => {
  const [value, setValue] = useState('');

  return (
    <TextInput
      multiline
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        onChange?.(event.target.value);
      }}
    />
  );
};

describe('<TextInput />', () => {
  it('should render a text input by default', () => {
    const { container } = render(<TextInput />);
    const input = container.querySelector('input');

    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('type', 'text');
    expect(input).not.toHaveAttribute('required');
    expect(container.querySelector('textarea')).toBeNull();
  });

  it('should fire event callbacks', () => {
    const handleChange = vi.fn();
    const handleFocus = vi.fn();
    const handleBlur = vi.fn();
    const handleKeyUp = vi.fn();
    const handleKeyDown = vi.fn();
    const { getByRole } = render(
      <TextInput
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyUp={handleKeyUp}
        onKeyDown={handleKeyDown}
      />
    );
    const input = getByRole('textbox');

    // simulating user input: gain focus, key input (keydown, (input), change, keyup), blur

    input.focus();
    expect(handleFocus).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document.activeElement as HTMLInputElement, { key: 'a' });
    expect(handleKeyDown).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { value: 'a' } });
    expect(handleChange).toHaveBeenCalledTimes(1);

    fireEvent.keyUp(document.activeElement as HTMLInputElement, { key: 'a' });
    expect(handleKeyUp).toHaveBeenCalledTimes(1);

    input.blur();
    expect(handleBlur).toHaveBeenCalledTimes(1);
  });

  it('should update a controlled value while typing', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    const { getByRole } = render(<ControlledInput onChange={handleChange} />);
    const input = getByRole('textbox');

    await user.type(input, 'hey');

    expect(input).toHaveValue('hey');
    expect(handleChange).toHaveBeenCalledTimes(3);
    expect(handleChange).toHaveBeenLastCalledWith('hey');
  });

  it('should considered [] as controlled', () => {
    const { getByRole } = render(<TextInput value={[]} />);
    const input = getByRole('textbox');

    expect(input).toHaveProperty('value', '');
    fireEvent.change(input, { target: { value: 'do not work' } });
    expect(input).toHaveProperty('value', '');
  });

  describe('prop: fullWidth', () => {
    it('should make the wrapper full width', () => {
      const { container } = render(<TextInput fullWidth />);
      const wrapper = container.firstElementChild;

      expect(wrapper).toHaveClass('w-full');
    });

    it('should leave the wrapper to its content otherwise', () => {
      const { container } = render(<TextInput />);
      const wrapper = container.firstElementChild;

      expect(wrapper).not.toHaveClass('w-full');
    });
  });

  describe('prop: variant', () => {
    it('should be "default" by default', () => {
      const { getByTestId } = render(<TextInput />);
      expect(getByTestId('variant-default')).toBeInTheDocument();
    });
    it('should handle "flat" variant', () => {
      const { getByTestId } = render(<TextInput variant='flat' />);
      expect(getByTestId('variant-flat')).toBeInTheDocument();
    });
  });

  describe('prop: disabled', () => {
    it('should render a disabled, read-only <input /> that ignores typing', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      const { getByRole } = render(<TextInput disabled onChange={handleChange} />);
      const input = getByRole('textbox');

      expect(input).toBeDisabled();
      expect(input).toHaveAttribute('readOnly');

      await user.type(input, 'do not work');
      fireEvent.change(input, { target: { value: 'do not work' } });

      expect(handleChange).not.toHaveBeenCalled();
    });

    it('should be overridden by props', () => {
      const { getByRole, rerender } = render(<TextInput disabled />);

      rerender(<TextInput disabled={false} />);

      const input = getByRole('textbox');

      expect(input).not.toBeDisabled();
      expect(input).not.toHaveAttribute('readOnly');
    });
  });

  describe('ref', () => {
    it('should forwardRef to native input', () => {
      const inputRef = createRef<HTMLInputElement>();
      const { container, unmount } = render(<TextInput ref={inputRef} />);

      expect(inputRef.current).toBe(container.querySelector('input'));

      unmount();

      expect(inputRef.current).toBeNull();
    });

    it('should forwardRef to the textarea when multiline', () => {
      const textareaRef = createRef<HTMLTextAreaElement>();
      const { container, unmount } = render(<TextInput multiline ref={textareaRef} />);

      expect(textareaRef.current).toBe(container.querySelector('textarea'));

      unmount();

      expect(textareaRef.current).toBeNull();
    });
  });

  describe('multiline', () => {
    it('should render textarea when passed the multiline prop', () => {
      const { container } = render(<TextInput multiline />);
      const textarea = container.querySelector('textarea');

      expect(textarea).not.toBe(null);
      expect(container.querySelector('input')).toBeNull();
    });

    it('should forward rows prop', () => {
      const { container } = render(<TextInput multiline rows={3} />);
      const textarea = container.querySelector('textarea');

      expect(textarea).toHaveAttribute('rows', '3');
    });

    it('should render a disabled, read-only <textarea /> that ignores typing', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      const { getByRole } = render(<TextInput multiline disabled onChange={handleChange} />);
      const textarea = getByRole('textbox');

      expect(textarea.tagName).toBe('TEXTAREA');
      expect(textarea).toBeDisabled();
      expect(textarea).toHaveAttribute('readOnly');

      await user.type(textarea, 'do not work');
      fireEvent.change(textarea, { target: { value: 'do not work' } });

      expect(handleChange).not.toHaveBeenCalled();
    });

    it('should update a controlled value while typing', async () => {
      const user = userEvent.setup();
      const { getByRole } = render(<ControlledTextarea />);
      const textarea = getByRole('textbox');

      await user.type(textarea, 'hey');

      expect(textarea.tagName).toBe('TEXTAREA');
      expect(textarea).toHaveValue('hey');
    });
  });

  describe('form submission', () => {
    it('should contribute its value from a single-line input', async () => {
      const user = userEvent.setup();
      const handleSubmit = vi.fn();
      let formData: FormData | undefined;

      const { getByRole } = render(
        <form
          onSubmit={(event) => {
            event.preventDefault();
            formData = new FormData(event.currentTarget);
            handleSubmit();
          }}
        >
          <TextInput name='q' />
          <button type='submit'>send</button>
        </form>
      );

      await user.type(getByRole('textbox'), 'win95');
      await user.click(getByRole('button', { name: 'send' }));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(formData?.get('q')).toBe('win95');
    });

    it('should contribute its value from a multiline textarea', async () => {
      const user = userEvent.setup();
      const handleSubmit = vi.fn();
      let formData: FormData | undefined;

      const { getByRole } = render(
        <form
          onSubmit={(event) => {
            event.preventDefault();
            formData = new FormData(event.currentTarget);
            handleSubmit();
          }}
        >
          <TextInput multiline name='notes' />
          <button type='submit'>send</button>
        </form>
      );

      await user.type(getByRole('textbox'), 'win95');
      await user.click(getByRole('button', { name: 'send' }));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(formData?.get('notes')).toBe('win95');
    });
  });

  describe('scrollbars prop', () => {
    const originalMatchMedia = window.matchMedia;
    const originalSupports = CSS.supports;

    type Mode = 'native' | 'css' | 'drawn';

    const setMode = (mode: Mode) => {
      const fine = mode !== 'native';
      const gecko = mode === 'drawn';
      window.matchMedia = vi.fn(
        (query: string) =>
          ({
            matches: fine && query === '(pointer: fine)',
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false
          }) as unknown as MediaQueryList
      ) as unknown as typeof window.matchMedia;
      CSS.supports = vi.fn(() => gecko) as unknown as typeof CSS.supports;
    };

    afterEach(() => {
      vi.restoreAllMocks();
      window.matchMedia = originalMatchMedia;
      CSS.supports = originalSupports;
    });

    it('should not render an overlay for a single-line input with scrollbars="drawn"', async () => {
      setMode('drawn');
      const { container } = render(<TextInput scrollbars='drawn' />);
      const wrapper = container.firstElementChild as HTMLElement;
      const input = container.querySelector('input') as HTMLInputElement;

      await waitFor(() => {
        expect(wrapper.children).toHaveLength(1);
      });

      expect(input).toBeInTheDocument();
      expect(container.querySelector('textarea')).toBeNull();
      expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
      expect(container.querySelector('.w95-scrollbar-track')).toBeNull();
      expect(input).not.toHaveAttribute('scrollbars');
      expect(wrapper).not.toHaveAttribute('scrollbars');
      expect(input).not.toHaveClass('w95-scrollbar-hidden');
      expect(wrapper).not.toHaveClass('w95-scrollbar-hidden');
      expect(wrapper.children[0]).toBe(input);

      const plainContainer = render(<TextInput />).container;
      const plainWrapper = plainContainer.firstElementChild as HTMLElement;
      expect(plainWrapper.children).toHaveLength(wrapper.children.length);
    });

    it('should keep multiline native output unchanged under a native/touch mock', () => {
      setMode('native');
      const { container } = render(<TextInput multiline />);
      const wrapper = container.firstElementChild as HTMLElement;
      const textarea = container.querySelector(
        'textarea'
      ) as HTMLTextAreaElement;

      expect(wrapper.children).toHaveLength(1);
      expect(textarea).toHaveClass('custom-scrollbar');
      expect(textarea).not.toHaveClass('w95-scrollbar-hidden');
      expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
      expect(container.querySelector('.w95-scrollbar-track')).toBeNull();
      expect(textarea).not.toHaveAttribute('scrollbars');
      expect(wrapper).not.toHaveAttribute('scrollbars');

      const explicitNative = render(
        <TextInput multiline scrollbars='native' />
      );
      expect(
        explicitNative.container.querySelector('textarea')
      ).toHaveClass('custom-scrollbar');
      expect(
        explicitNative.container.querySelector('[aria-hidden="true"]')
      ).toBeNull();
      expect(explicitNative.container.querySelector('textarea')).not.toHaveAttribute(
        'scrollbars'
      );
    });

    it('should render the drawn overlay after the textarea and reserve padding on input', async () => {
      setMode('drawn');
      const textareaRef = createRef<HTMLTextAreaElement>();
      const { container } = render(
        <TextInput multiline scrollbars='drawn' ref={textareaRef} />
      );
      const wrapper = container.firstElementChild as HTMLElement;
      const textarea = container.querySelector(
        'textarea'
      ) as HTMLTextAreaElement;

      await waitFor(() => {
        expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
      });

      const overlay = container.querySelector(
        '[aria-hidden="true"]'
      ) as HTMLElement;

      expect(wrapper).toHaveClass('inset-surface');
      expect(wrapper.children).toHaveLength(2);
      expect(wrapper.children[0]).toBe(textarea);
      expect(wrapper.children[1]).toBe(overlay);
      expect(overlay.previousElementSibling).toBe(textarea);
      expect(overlay).toHaveClass('pointer-events-none', 'absolute');
      expect(overlay).not.toHaveClass('w95-scrollbar-flat');
      expect(overlay).toHaveStyle({ inset: '2px' });
      expect(textarea).toHaveClass('w95-scrollbar-hidden');
      expect(textarea).not.toHaveAttribute('scrollbars');
      expect(textareaRef.current).toBe(textarea);
      expect(textarea.style.paddingRight).toBe('');
      expect(overlay.querySelector('.w95-scrollbar-track')).toBeNull();

      Object.defineProperty(textarea, 'scrollHeight', {
        configurable: true,
        value: 400
      });
      Object.defineProperty(textarea, 'clientHeight', {
        configurable: true,
        value: 100
      });

      fireEvent.input(textarea);

      await waitFor(() => {
        expect(overlay.querySelector('.w95-scrollbar-track')).not.toBeNull();
      });
      expect(textarea.style.paddingRight).toBe('26px');
      expect(overlay.querySelector('.w95-scrollbar-thumb')).not.toBeNull();
    });

    it('should render a flat drawn overlay with inset 0 inside the relative flat wrapper', async () => {
      setMode('drawn');
      const textareaRef = createRef<HTMLTextAreaElement>();
      const { container } = render(
        <TextInput
          multiline
          variant='flat'
          scrollbars='drawn'
          ref={textareaRef}
        />
      );
      const wrapper = container.firstElementChild as HTMLElement;
      const textarea = container.querySelector(
        'textarea'
      ) as HTMLTextAreaElement;

      await waitFor(() => {
        expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
      });

      const overlay = container.querySelector(
        '[aria-hidden="true"]'
      ) as HTMLElement;

      expect(wrapper).toHaveClass('relative');
      expect(wrapper).not.toHaveClass('inset-surface');
      expect(wrapper.children).toHaveLength(2);
      expect(wrapper.children[1]).toBe(overlay);
      expect(overlay).toHaveClass('w95-scrollbar-flat');
      expect(overlay).toHaveStyle({ inset: '0px' });
      expect(textarea).toHaveClass('w95-scrollbar-hidden');
      expect(textareaRef.current).toBe(textarea);
    });

    it('should render no overlay in the css mode path', async () => {
      setMode('css');
      const { container } = render(
        <TextInput multiline scrollbars='drawn' />
      );
      const textarea = container.querySelector(
        'textarea'
      ) as HTMLTextAreaElement;

      await waitFor(() => {
        expect(window.matchMedia).toHaveBeenCalledWith('(pointer: fine)');
        expect(CSS.supports).toHaveBeenCalledWith('-moz-appearance', 'none');
      });

      expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
      expect(container.querySelector('.w95-scrollbar-track')).toBeNull();
      expect(textarea).not.toHaveClass('w95-scrollbar-hidden');
      expect(textarea).toHaveClass('custom-scrollbar');
    });

    it('should render no overlay and drop custom-scrollbar in touch mode', async () => {
      setMode('native');
      const { container, unmount } = render(
        <TextInput multiline scrollbars='drawn' />
      );
      const textarea = container.querySelector(
        'textarea'
      ) as HTMLTextAreaElement;

      await waitFor(() => {
        expect(textarea).not.toHaveClass('custom-scrollbar');
      });

      expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
      expect(container.querySelector('.w95-scrollbar-track')).toBeNull();
      expect(textarea).not.toHaveClass('w95-scrollbar-hidden');

      unmount();
      expect(textarea).toHaveClass('custom-scrollbar');
    });
  });
});
