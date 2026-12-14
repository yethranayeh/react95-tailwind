import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Handle } from './Handle';

describe('<Handle />', () => {
  it('should render a hidden bar div', () => {
    const { container } = render(<Handle />);
    const barEl = container.firstElementChild;

    expect(barEl).toBeInTheDocument();
    expect(barEl?.tagName).toBe('DIV');
    expect(barEl).toHaveAttribute('aria-hidden', 'true');
  });

  it('should let aria-hidden be overridden', () => {
    const { container } = render(<Handle aria-hidden='false' />);
    const barEl = container.firstElementChild;

    expect(barEl).toHaveAttribute('aria-hidden', 'false');
  });

  it('should use border-box sizing', () => {
    const { container } = render(<Handle />);
    const barEl = container.firstElementChild;

    expect(barEl).toHaveClass('box-border');
  });

  it('should handle custom style', () => {
    const { container } = render(
      <Handle style={{ backgroundColor: 'papayawhip' }} />
    );
    const barEl = container.firstElementChild;

    expect(barEl).toHaveAttribute(
      'style',
      'height: 100%; background-color: papayawhip;'
    );
  });

  it('should handle custom props', () => {
    const customProps = { title: 'potatoe' };
    const { container } = render(<Handle {...customProps} />);
    const barEl = container.firstElementChild;

    expect(barEl).toHaveAttribute('title', 'potatoe');
  });

  it('should merge a custom className', () => {
    const { container } = render(<Handle className='my-handle' />);
    const barEl = container.firstElementChild;

    expect(barEl).toHaveClass('my-handle');
    expect(barEl).toHaveClass('inline-block');
  });

  describe('prop: size', () => {
    it('should set a string size as given', () => {
      const { container } = render(<Handle size='85%' />);
      const barEl = container.firstElementChild;

      expect(barEl).toHaveStyle({ height: '85%' });
    });

    it('when passed a number, sets size in px', () => {
      const { container } = render(<Handle size={25} />);
      const barEl = container.firstElementChild;

      expect(barEl).toHaveStyle({ height: '25px' });
    });
  });

  describe('ref', () => {
    it('forwards the ref to the root div and clears it on unmount', () => {
      const handleRef = createRef<HTMLDivElement>();
      const { unmount } = render(<Handle ref={handleRef} />);

      expect(handleRef.current?.tagName).toBe('DIV');

      unmount();

      expect(handleRef.current).toBeNull();
    });
  });
});
