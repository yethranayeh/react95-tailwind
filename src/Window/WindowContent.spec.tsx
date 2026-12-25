import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { WindowContent } from './WindowContent';

describe('<WindowContent />', () => {
  it('should render a div by default', () => {
    const { container } = render(<WindowContent />);
    const content = container.firstElementChild;

    expect(content).toBeInTheDocument();
    expect(content?.tagName).toBe('DIV');
  });

  it('should render children', () => {
    const { getByText } = render(
      <WindowContent>
        <span>Hi there!</span>
      </WindowContent>
    );

    expect(getByText('Hi there!')).toBeInTheDocument();
  });

  it('should render the padding and content-box classes', () => {
    const { container } = render(<WindowContent />);
    const content = container.firstElementChild;

    expect(content).toHaveClass('p-[16px]');
    expect(content).toHaveClass('box-content');
  });

  it('should keep a custom className alongside the base classes', () => {
    const { container } = render(<WindowContent className='my-content' />);
    const content = container.firstElementChild;

    expect(content).toHaveClass('my-content');
    expect(content).toHaveClass('p-[16px]');
    expect(content).toHaveClass('box-content');
  });

  it('should render a custom element', () => {
    const { container } = render(<WindowContent as='section' />);
    const content = container.firstElementChild;

    expect(content?.tagName).toBe('SECTION');
  });

  it('should leave its text selectable, unlike the header and controls', () => {
    const { container } = render(<WindowContent />);

    expect(container.firstElementChild).not.toHaveClass('select-none');
  });

  it('should hand the ref the element on mount and null after unmount', () => {
    const contentRef = createRef<HTMLDivElement>();
    const { container, unmount } = render(<WindowContent ref={contentRef} />);

    expect(contentRef.current).toBe(container.firstElementChild);

    unmount();

    expect(contentRef.current).toBeNull();
  });
});
