import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Window } from './Window';

/*
 * The react-draggable shape: a wrapper owns a ref, hands it to the window it
 * renders, and the consumer keeps using that ref across the window's life.
 */
const DraggableWindow = React.forwardRef<
  HTMLDivElement,
  { children?: React.ReactNode }
>(function DraggableWindow({ children }, ref) {
  return (
    <div data-testid='drag-parent'>
      <Window ref={ref} resizable>
        {children}
      </Window>
    </div>
  );
});

describe('<Window />', () => {
  it('should render a div by default', () => {
    const { container } = render(<Window />);
    const windowEl = container.firstElementChild;

    expect(windowEl).toBeInTheDocument();
    expect(windowEl?.tagName).toBe('DIV');
  });

  it('should render the base box and border classes', () => {
    const { container } = render(<Window />);
    const windowEl = container.firstElementChild;

    expect(windowEl).toHaveClass('relative');
    expect(windowEl).toHaveClass('p-[4px]');
    expect(windowEl).toHaveClass('box-border');
    expect(windowEl).toHaveClass('border-w95');
    expect(windowEl).toHaveClass('border-window');
  });

  it('should render children', () => {
    const { getByText } = render(
      <Window>
        <span>Hi there!</span>
      </Window>
    );

    expect(getByText('Hi there!')).toBeInTheDocument();
  });

  it('should render custom props', () => {
    const { container } = render(<Window title='window' />);
    const windowEl = container.firstElementChild;

    expect(windowEl).toHaveAttribute('title', 'window');
  });

  describe('prop: resizable', () => {
    it('should not render the grip by default', () => {
      const { queryByTestId } = render(<Window />);

      expect(queryByTestId('resizeHandle')).not.toBeInTheDocument();
    });

    it('should render the grip as a span carrying the handle class', () => {
      // `.window-resize-handle` sets the cursor (nwse-resize) and paints the
      // grip, so jsdom cannot compute either: the class is the contract.
      const { queryByTestId } = render(<Window resizable />);
      const handle = queryByTestId('resizeHandle');

      expect(handle).toBeInTheDocument();
      expect(handle?.tagName).toBe('SPAN');
      expect(handle).toHaveClass('window-resize-handle');
    });

    it('should hand resizeRef the grip on mount and null after unmount', () => {
      const resizeRef = createRef<HTMLSpanElement>();
      const { queryByTestId, unmount } = render(
        <Window resizable resizeRef={resizeRef} />
      );

      expect(resizeRef.current).toBe(queryByTestId('resizeHandle'));

      unmount();

      expect(resizeRef.current).toBeNull();
    });
  });

  describe('prop: shadow', () => {
    it('should render the frame shadow by default', () => {
      const { container } = render(<Window />);

      expect(container.firstElementChild).toHaveClass('frame-shadow');
      expect(container.firstElementChild).not.toHaveAttribute('shadow');
    });

    it('should drop the shadow class and never forward the prop', () => {
      const { container } = render(<Window shadow={false} />);
      const windowEl = container.firstElementChild;

      expect(windowEl).not.toHaveClass('frame-shadow');
      expect(windowEl).not.toHaveAttribute('shadow');
    });
  });

  it('should keep a custom className alongside the base classes', () => {
    const { container } = render(<Window className='my-window' />);
    const windowEl = container.firstElementChild;

    expect(windowEl).toHaveClass('my-window');
    expect(windowEl).toHaveClass('relative');
    expect(windowEl).toHaveClass('border-window');
  });

  it('should render a custom element', () => {
    const { container } = render(<Window as='section' />);
    const windowEl = container.firstElementChild;

    expect(windowEl?.tagName).toBe('SECTION');
  });

  it('should hand the window ref the element on mount and null after unmount', () => {
    const windowRef = createRef<HTMLDivElement>();
    const { container, unmount } = render(<Window ref={windowRef} />);

    expect(windowRef.current).toBe(container.firstElementChild);

    unmount();

    expect(windowRef.current).toBeNull();
  });

  it('should give a consumer wrapper the same element and survive unmount', () => {
    const windowRef = createRef<HTMLDivElement>();
    const { getByTestId, getByText, unmount } = render(
      <DraggableWindow ref={windowRef}>dragged</DraggableWindow>
    );
    const parent = getByTestId('drag-parent');
    const windowEl = windowRef.current;

    expect(windowEl).toBe(parent.firstElementChild);
    expect(windowEl).toHaveClass('border-window');
    expect(windowEl).toContainElement(getByText('dragged'));

    unmount();

    expect(windowRef.current).toBeNull();
  });
});
