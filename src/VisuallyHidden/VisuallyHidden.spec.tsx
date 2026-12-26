import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { VisuallyHidden } from './VisuallyHidden';

describe('<VisuallyHidden />', () => {
  it('renders a span with sr-only and its children', () => {
    const { container } = render(<VisuallyHidden>hidden text</VisuallyHidden>);
    const hiddenEl = container.firstElementChild;

    expect(hiddenEl?.tagName).toBe('SPAN');
    expect(hiddenEl).toHaveClass('sr-only');
    expect(hiddenEl).toHaveTextContent('hidden text');
  });

  it('keeps the text queryable in the DOM', () => {
    const { getByText } = render(<VisuallyHidden>save file</VisuallyHidden>);

    expect(getByText('save file')).toBeInTheDocument();
  });

  it("renders as='caption' as a direct child of a table", () => {
    const { container, getByText } = render(
      <table>
        <VisuallyHidden as='caption'>Sales</VisuallyHidden>
        <tbody>
          <tr>
            <td>42</td>
          </tr>
        </tbody>
      </table>
    );
    const tableEl = container.firstElementChild;
    const captionEl = getByText('Sales');

    expect(captionEl.tagName).toBe('CAPTION');
    expect(captionEl.parentElement).toBe(tableEl);
    expect(captionEl).toHaveClass('sr-only');
    expect(captionEl).not.toHaveAttribute('as');
  });

  it('merges a custom className', () => {
    const { container } = render(
      <VisuallyHidden className='my-hidden'>text</VisuallyHidden>
    );
    const hiddenEl = container.firstElementChild;

    expect(hiddenEl).toHaveClass('sr-only');
    expect(hiddenEl).toHaveClass('my-hidden');
  });

  it('forwards style and HTML/data attributes', () => {
    const { container } = render(
      <VisuallyHidden
        style={{ color: 'red' }}
        data-testid='hidden'
        title='note'
      >
        text
      </VisuallyHidden>
    );
    const hiddenEl = container.firstElementChild;

    expect(hiddenEl).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    expect(hiddenEl).toHaveAttribute('data-testid', 'hidden');
    expect(hiddenEl).toHaveAttribute('title', 'note');
  });

  describe('ref', () => {
    it('forwards the ref to the root element and clears it on unmount', () => {
      const hiddenRef = createRef<HTMLElement>();
      const { unmount } = render(
        <VisuallyHidden ref={hiddenRef}>text</VisuallyHidden>
      );

      expect(hiddenRef.current?.tagName).toBe('SPAN');

      unmount();

      expect(hiddenRef.current).toBeNull();
    });
  });
});
