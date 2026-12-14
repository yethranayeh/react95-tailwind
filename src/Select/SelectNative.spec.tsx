// Ported from the inherited suite in the Tailwind era: plain `render`, no
// ThemeProvider and no style rules. SelectNative is the reference's native
// `<select>` inside the same wrapper, so these cases are the element's own —
// the option mapping, the change contract, the label and the form — and none of
// them reach into the dropdown, which `Select.spec.tsx` covers.

import { fireEvent, render } from '@testing-library/react';
import React, { createRef } from 'react';

import { SelectNative } from './SelectNative';
import { SelectOption } from './Select.types';

const options: SelectOption<string>[] = [
  { label: 'ten', value: '10' },
  { label: 'twenty', value: '20' },
  { label: 'thirty', value: '30' }
];

describe('<SelectNative />', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('element and options', () => {
    it('renders a <select />', () => {
      const { container } = render(<SelectNative options={options} />);

      expect(container.querySelector('select')).toBeInTheDocument();
    });

    it('renders one <option> per option, ignoring null entries', () => {
      const { container } = render(
        <SelectNative options={[...options, null]} />
      );

      expect(container.querySelectorAll('option')).toHaveLength(3);
    });

    it('uses values for labels', () => {
      const optionsWithoutLabels = options.map(({ value }) => ({ value }));
      const { getByTestId } = render(
        <SelectNative data-testid='select' options={optionsWithoutLabels} />
      );

      expect(getByTestId('select')).toHaveTextContent('10');
    });

    it('starts on defaultValue, and on the first option without one', () => {
      const { getAllByTestId } = render(
        <>
          <SelectNative data-testid='chosen' defaultValue='20' options={options} />
          <SelectNative data-testid='fallback' options={options} />
        </>
      );

      expect(getAllByTestId('chosen')[0]).toHaveValue('20');
      expect(getAllByTestId('fallback')[0]).toHaveValue('10');
    });

    it('is disabled natively, and readOnly is not disabled', () => {
      const { getAllByTestId } = render(
        <>
          <SelectNative data-testid='enabled' options={options} />
          <SelectNative data-testid='disabled' disabled options={options} />
          <SelectNative data-testid='readOnly' options={options} readOnly />
        </>
      );

      expect(getAllByTestId('enabled')[0]).not.toBeDisabled();
      expect(getAllByTestId('disabled')[0]).toBeDisabled();
      // readOnly is the component's own gate, not the element's attribute
      expect(getAllByTestId('readOnly')[0]).not.toBeDisabled();
    });

    it('forwards a ref to the <select>', () => {
      const ref = createRef<HTMLSelectElement>();
      const { container } = render(
        <SelectNative options={options} ref={ref} />
      );

      expect(ref.current).toBe(container.querySelector('select'));
    });

    it('merges className on the wrapper, not on the select', () => {
      const { container, getByTestId } = render(
        <SelectNative
          className='custom-native'
          data-testid='select'
          options={options}
        />
      );

      expect(getByTestId('select')).not.toHaveClass('custom-native');
      expect(container.firstElementChild).toHaveClass('custom-native');
    });

    it('puts width on the wrapper', () => {
      const { container } = render(
        <SelectNative options={options} width={200} />
      );

      expect(container.firstElementChild).toHaveStyle({ width: '200px' });
    });
  });

  describe('prop: onChange', () => {
    it('calls onChange if not disabled or readOnly', () => {
      const handleChange = vi.fn();
      const { getAllByTestId } = render(
        <>
          <SelectNative
            data-testid='selectEnabled'
            onChange={handleChange}
            options={options}
          />
          <SelectNative
            data-testid='selectDisabled'
            disabled
            onChange={handleChange}
            options={options}
          />
          <SelectNative
            data-testid='selectReadOnly'
            onChange={handleChange}
            options={options}
            readOnly
          />
        </>
      );

      for (const id of ['selectEnabled', 'selectDisabled', 'selectReadOnly']) {
        fireEvent.change(getAllByTestId(id)[0]);
      }

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange).toHaveBeenCalledWith(options[0], {
        fromEvent: expect.objectContaining({ type: 'change' })
      });
    });

    it('reports the chosen option and moves the select', () => {
      const handleChange = vi.fn();
      const { getByTestId } = render(
        <SelectNative
          data-testid='select'
          onChange={handleChange}
          options={options}
        />
      );
      const select = getByTestId('select');

      fireEvent.change(select, { target: { value: '30' } });

      expect(handleChange).toHaveBeenCalledWith(options[2], {
        fromEvent: expect.objectContaining({ type: 'change' })
      });
      expect(select).toHaveValue('30');
    });

    it('follows a controlled value, and reports without applying it', () => {
      const handleChange = vi.fn();
      const { getByTestId } = render(
        <SelectNative
          data-testid='select'
          onChange={handleChange}
          options={options}
          value='20'
        />
      );
      const select = getByTestId('select');

      expect(select).toHaveValue('20');

      fireEvent.change(select, { target: { value: '30' } });

      expect(handleChange).toHaveBeenCalledWith(options[2], {
        fromEvent: expect.objectContaining({ type: 'change' })
      });
      expect(select).toHaveValue('20');
    });

    it('ignores a value that is not one of its options', () => {
      const handleChange = vi.fn();
      const { getByTestId } = render(
        <SelectNative
          data-testid='select'
          onChange={handleChange}
          options={options}
        />
      );

      fireEvent.change(getByTestId('select'), { target: { value: 'unknown' } });

      expect(handleChange).not.toHaveBeenCalled();
    });
  });

  describe('label and form', () => {
    it('can be labelled with a <label />', () => {
      const { getByLabelText } = render(
        <>
          <label htmlFor='select'>A select</label>
          <SelectNative id='select' options={options} />
        </>
      );

      expect(getByLabelText('A select')).toHaveProperty('tagName', 'SELECT');
    });

    it('submits its own value from a real form submit', () => {
      let submitted: FormData | undefined;
      const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        submitted = new FormData(event.currentTarget);
      };
      const { getByTestId } = render(
        <form onSubmit={onSubmit}>
          <SelectNative data-testid='select' name='size' options={options} />
        </form>
      );
      const select = getByTestId('select');

      fireEvent.submit(select.closest('form') as HTMLFormElement);
      expect(submitted?.get('size')).toBe('10');

      fireEvent.change(select, { target: { value: '20' } });
      fireEvent.submit(select.closest('form') as HTMLFormElement);

      expect(submitted?.get('size')).toBe('20');
    });
  });
});
