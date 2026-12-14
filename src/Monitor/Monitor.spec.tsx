import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Monitor } from './Monitor';

describe('<Monitor />', () => {
  it('should render', () => {
    const { container } = render(<Monitor />);
    const monitorElement = container.firstElementChild;

    expect(monitorElement).toBeInTheDocument();
  });

  it('should render the wrapper > inner > monitor-body > background structure', () => {
    const { container, getByTestId } = render(<Monitor />);
    const wrapper = container.firstElementChild;
    const inner = wrapper?.firstElementChild;
    const body = inner?.firstElementChild;
    const background = getByTestId('background');

    expect(wrapper).toHaveClass('relative');
    expect(inner).toHaveClass('relative');
    expect(body).toHaveClass('monitor-body');
    expect(body?.contains(background)).toBe(true);
    expect(background.parentElement).toBe(body);
  });

  it('should handle custom props', () => {
    const customProps: React.HTMLAttributes<HTMLDivElement> = {
      title: 'potatoe'
    };
    const { container } = render(<Monitor {...customProps} />);
    const monitorElement = container.firstElementChild;

    expect(monitorElement).toHaveAttribute('title', 'potatoe');
  });

  it('should merge a custom className on the wrapper', () => {
    const { container } = render(<Monitor className='my-monitor' />);
    const monitorElement = container.firstElementChild;

    expect(monitorElement).toHaveClass('my-monitor');
    expect(monitorElement).toHaveClass('inline-block');
  });

  describe('prop: backgroundStyles', () => {
    it('should forward styles to background element', () => {
      const { getByTestId } = render(
        <Monitor backgroundStyles={{ backgroundColor: 'papayawhip' }} />
      );
      const backgroundElement = getByTestId('background');

      expect(backgroundElement).toHaveAttribute(
        'style',
        'background-color: papayawhip;'
      );
    });
  });

  describe('prop: children', () => {
    it('children should be rendered in background element', () => {
      const { getByTestId } = render(<Monitor>Hi!</Monitor>);
      const backgroundElement = getByTestId('background');

      expect(backgroundElement.innerHTML).toBe('Hi!');
    });
  });

  describe('ref', () => {
    it('forwards the ref to the wrapper and clears it on unmount', () => {
      const monitorRef = createRef<HTMLDivElement>();
      const { container, unmount } = render(<Monitor ref={monitorRef} />);

      expect(monitorRef.current).toBe(container.firstElementChild);

      unmount();

      expect(monitorRef.current).toBeNull();
    });
  });
});
