// jsdom neither evaluates media queries nor loads components.css, so this suite
// pins the reduced-motion wiring through the inline custom properties on the
// image span. The visual stage proves the paint.

import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Hourglass } from './Hourglass';

describe('<Hourglass />', () => {
  it('should render a root div with the hourglass image span', () => {
    const { container } = render(<Hourglass />);
    const hourglass = container.firstElementChild;

    expect(hourglass).toBeInTheDocument();
    expect(hourglass?.tagName).toBe('DIV');
    expect(hourglass?.querySelector('span.hourglass-image')).not.toBeNull();
  });

  it('should render the default 30px size', () => {
    const { container } = render(<Hourglass />);
    const hourglass = container.firstElementChild;

    expect(hourglass).toHaveStyle({ width: '30px', height: '30px' });
  });

  it('should render correct size', () => {
    const { container } = render(<Hourglass size='66px' />);
    const hourglass = container.firstElementChild;

    expect(hourglass).toHaveStyle({ width: '66px', height: '66px' });
  });

  it('should set the animated and still custom properties on the image span', () => {
    const { container } = render(<Hourglass />);
    const image = container.querySelector('span.hourglass-image') as HTMLElement;
    const animated = image.style.getPropertyValue('--hourglass-animated');
    const still = image.style.getPropertyValue('--hourglass-still');

    expect(animated).toContain('data:image/gif');
    expect(still).toContain('data:image/png');
  });

  it('should handle custom props', () => {
    const customProps: React.HTMLAttributes<HTMLSpanElement> = {
      title: 'hourglass'
    };
    const { container } = render(<Hourglass {...customProps} />);
    const hourglass = container.firstElementChild;

    expect(hourglass).toHaveAttribute('title', 'hourglass');
  });

  it('should merge a custom className', () => {
    const { container } = render(<Hourglass className='my-hourglass' />);
    const hourglass = container.firstElementChild;

    expect(hourglass).toHaveClass('my-hourglass');
    expect(hourglass).toHaveClass('inline-block');
  });

  describe('ref', () => {
    it('forwards the ref to the root div and clears it on unmount', () => {
      const hourglassRef = createRef<HTMLSpanElement>();
      const { container, unmount } = render(<Hourglass ref={hourglassRef} />);

      expect(hourglassRef.current).toBe(container.firstElementChild);

      unmount();

      expect(hourglassRef.current).toBeNull();
    });
  });
});
