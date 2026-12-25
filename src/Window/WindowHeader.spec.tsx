import { render } from '@testing-library/react';
import React from 'react';

import { Button } from '../Button';

import { WindowHeader } from './WindowHeader';

describe('<WindowHeader />', () => {
  it('should render a div by default', () => {
    const { container } = render(<WindowHeader />);
    const header = container.firstElementChild;

    expect(header).toBeInTheDocument();
    expect(header?.tagName).toBe('DIV');
    expect(header).toHaveClass('window-header');
  });

  it('should render children', () => {
    const { getByText } = render(
      <WindowHeader>
        <span>Hi there!</span>
      </WindowHeader>
    );

    expect(getByText('Hi there!')).toBeInTheDocument();
  });

  describe('prop: active', () => {
    it('should paint the active pair by default', () => {
      const { container } = render(<WindowHeader />);
      const header = container.firstElementChild;

      expect(header).toHaveClass('bg-header-background');
      expect(header).toHaveClass('text-header-text');
      expect(header).not.toHaveClass('bg-header-not-active-background');
      expect(header).not.toHaveClass('text-header-not-active-text');
    });

    it('should swap to the inactive pair when set to false', () => {
      const { container } = render(<WindowHeader active={false} />);
      const header = container.firstElementChild;

      expect(header).toHaveClass('bg-header-not-active-background');
      expect(header).toHaveClass('text-header-not-active-text');
      expect(header).not.toHaveClass('bg-header-background');
      expect(header).not.toHaveClass('text-header-text');
    });
  });

  it('should scope a Button child and keep its own button-layer class', () => {
    // The unlayered `.window-header .button-layer` rule sizes the button to
    // 31x27, so both halves of that selector have to be on the elements.
    const { container, getByRole } = render(
      <WindowHeader>
        <Button>close</Button>
      </WindowHeader>
    );
    const header = container.firstElementChild;
    const button = getByRole('button');

    expect(header).toHaveClass('window-header');
    expect(button).toHaveClass('button-layer');
    expect(button.closest('.window-header')).toBe(header);
  });

  it('should keep a custom className alongside the base classes', () => {
    const { container } = render(<WindowHeader className='my-header' />);
    const header = container.firstElementChild;

    expect(header).toHaveClass('my-header');
    expect(header).toHaveClass('window-header');
    expect(header).toHaveClass('box-content');
  });

  it('should render a custom element', () => {
    const { container } = render(<WindowHeader as='section' />);
    const header = container.firstElementChild;

    expect(header?.tagName).toBe('SECTION');
  });

  it('should disable text selection so dragging over the title never highlights it', () => {
    const { container } = render(<WindowHeader />);

    expect(container.firstElementChild).toHaveClass('select-none');
  });

  it('should let a consumer re-enable selection with className', () => {
    const { container } = render(<WindowHeader className='select-text' />);
    const header = container.firstElementChild;

    expect(header).not.toHaveClass('select-none');
    expect(header).toHaveClass('select-text');
  });
});
