import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Separator } from './Separator';

describe('<Separator />', () => {
  it('should render a div with role separator', () => {
    const { container } = render(<Separator />);
    const separator = container.firstElementChild;

    expect(separator).toBeInTheDocument();
    expect(separator?.tagName).toBe('DIV');
    expect(separator).toHaveAttribute('role', 'separator');
  });

  it('should let a consumer role and props win', () => {
    const { container } = render(<Separator role='presentation' title='line' />);
    const separator = container.firstElementChild;

    expect(separator).toHaveAttribute('role', 'presentation');
    expect(separator).toHaveAttribute('title', 'line');
  });

  it('should merge a custom className', () => {
    const { container } = render(<Separator className='my-separator' />);
    const separator = container.firstElementChild;

    expect(separator).toHaveClass('my-separator');
    expect(separator).toHaveClass('box-content');
  });

  describe('prop: orientation', () => {
    it('defaults to horizontal', () => {
      const { container } = render(<Separator />);
      const separator = container.firstElementChild;

      expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
      expect(separator).toHaveStyle({ width: '100%' });
    });

    it('sets aria-orientation and the height when vertical', () => {
      const { container } = render(
        <Separator orientation='vertical' size='53px' />
      );
      const separator = container.firstElementChild;

      expect(separator).toHaveAttribute('aria-orientation', 'vertical');
      expect(separator).toHaveStyle({ height: '53px' });
    });
  });

  describe('prop: size', () => {
    it('should set a string size as given', () => {
      const { container } = render(<Separator size='85%' />);
      const separator = container.firstElementChild;

      expect(separator).toHaveStyle({ width: '85%' });
    });

    it('when passed a number, sets size in px', () => {
      const { container } = render(<Separator size={25} />);
      const separator = container.firstElementChild;

      expect(separator).toHaveStyle({ width: '25px' });
    });

    it('should set height when vertical', () => {
      const { container } = render(<Separator size={25} orientation='vertical' />);
      const separator = container.firstElementChild;

      expect(separator).toHaveStyle({ height: '25px' });
    });
  });

  describe('ref', () => {
    it('forwards the ref to the root div and clears it on unmount', () => {
      const separatorRef = createRef<HTMLDivElement>();
      const { unmount } = render(<Separator ref={separatorRef} />);

      expect(separatorRef.current?.tagName).toBe('DIV');

      unmount();

      expect(separatorRef.current).toBeNull();
    });
  });
});
