import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { GroupBox } from './GroupBox';

describe('<GroupBox />', () => {
  it('should render a fieldset by default', () => {
    const { container } = render(<GroupBox />);
    const groupBox = container.firstElementChild;

    expect(groupBox).toBeInTheDocument();
    expect(groupBox?.tagName).toBe('FIELDSET');
  });

  it('should render children', () => {
    const textContent = 'Hi there!';
    const { getByText } = render(
      <GroupBox>
        <span>{textContent}</span>
      </GroupBox>
    );

    expect(getByText(textContent)).toBeInTheDocument();
  });

  describe('prop: label', () => {
    it('should render the label inside a legend', () => {
      const labelText = 'Name:';
      const { container, getByText } = render(<GroupBox label={labelText} />);
      const groupBox = container.firstElementChild as HTMLFieldSetElement;
      const legend = groupBox.querySelector('legend');

      expect(legend).not.toBeNull();
      expect(legend?.textContent).toBe(labelText);
      expect(getByText(labelText)).toBe(legend);
    });

    it('keeps the legend label unselectable but the fieldset selectable', () => {
      const { container } = render(<GroupBox label='Name:'>Body</GroupBox>);
      const groupBox = container.firstElementChild as HTMLFieldSetElement;
      const legend = groupBox.querySelector('legend');

      expect(legend).toHaveClass('select-none');
      expect(groupBox).not.toHaveClass('select-none');
    });

    it('when not provided, <legend /> element is not rendered', () => {
      const { container } = render(<GroupBox />);
      const groupBox = container.firstElementChild as HTMLFieldSetElement;

      expect(groupBox.querySelector('legend')).toBeNull();
    });
  });

  describe('prop: disabled', () => {
    it('should mark the fieldset disabled and its text as disabled', () => {
      const { container } = render(<GroupBox disabled />);
      const groupBox = container.firstElementChild;

      expect(groupBox).toHaveAttribute('aria-disabled', 'true');
      expect(groupBox).toHaveClass('text-disabled');
    });

    it('should not disable the fieldset when enabled', () => {
      const { container } = render(<GroupBox />);
      const groupBox = container.firstElementChild;

      expect(groupBox).not.toHaveAttribute('aria-disabled', 'true');
      expect(groupBox).not.toHaveClass('text-disabled');
    });
  });

  describe('prop: variant', () => {
    it('should paint the flat border for the "flat" variant', () => {
      const { container } = render(<GroupBox variant='flat' />);
      const groupBox = container.firstElementChild;

      expect(groupBox).toHaveClass('border-flat-dark');
      expect(groupBox).not.toHaveClass('border-border-lightest');
    });

    it('should paint the lightest border by default', () => {
      const { container } = render(<GroupBox />);
      const groupBox = container.firstElementChild;

      expect(groupBox).not.toHaveClass('border-flat-dark');
    });
  });

  it('should keep a custom className alongside the base classes', () => {
    const { container } = render(<GroupBox className='my-group' />);
    const groupBox = container.firstElementChild;

    expect(groupBox).toHaveClass('my-group');
    expect(groupBox).toHaveClass('border-w95');
  });

  it('should pass an unknown prop to the element', () => {
    const { container } = render(<GroupBox data-custom='yes' />);
    const groupBox = container.firstElementChild;

    expect(groupBox).toHaveAttribute('data-custom', 'yes');
  });

  it('should render a custom element', () => {
    const { container } = render(<GroupBox as='div' />);
    const groupBox = container.firstElementChild;

    expect(groupBox?.tagName).toBe('DIV');
  });

  it('should hand the ref the fieldset on mount and null after unmount', () => {
    const groupBoxRef = createRef<HTMLFieldSetElement>();
    const { container, unmount } = render(<GroupBox ref={groupBoxRef} />);

    expect(groupBoxRef.current).toBe(container.firstElementChild);
    expect(groupBoxRef.current?.tagName).toBe('FIELDSET');

    unmount();

    expect(groupBoxRef.current).toBeNull();
  });
});
