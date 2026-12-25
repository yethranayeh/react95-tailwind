// Ported from the inherited suite: plain `render`, no ThemeProvider and no
// style rules. The Tailwind classes live on the header; position is inline.

import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { AppBar } from './AppBar';

describe('<AppBar />', () => {
  it('should render a header', () => {
    const { container } = render(<AppBar>{''}</AppBar>);
    const headerEl = container.firstElementChild;

    expect(headerEl && headerEl.tagName).toBe('HEADER');
  });

  it('should render children', () => {
    const { container } = render(<AppBar>A nice app bar</AppBar>);
    const headerEl = container.firstElementChild;

    expect(headerEl).toHaveTextContent('A nice app bar');
  });

  it('should forward the ref to the header', () => {
    const headerRef = createRef<HTMLElement>();
    const { container } = render(<AppBar ref={headerRef}>{''}</AppBar>);

    expect(headerRef.current).toBe(container.firstElementChild);
  });

  it('should merge a custom className with its own classes', () => {
    const { container } = render(
      <AppBar className='custom-app-bar'>{''}</AppBar>
    );
    const headerEl = container.firstElementChild;

    expect(headerEl).toHaveClass('flex', 'custom-app-bar');
    expect(headerEl?.className.endsWith('custom-app-bar')).toBe(true);
  });

  it('should pass style through', () => {
    const { container } = render(
      <AppBar style={{ backgroundColor: 'papayawhip' }}>{''}</AppBar>
    );
    const headerEl = container.firstElementChild as HTMLElement;

    expect(headerEl.style.backgroundColor).toBe('papayawhip');
    expect(headerEl).toHaveStyle({ position: 'fixed' });
  });

  it('should render arbitrary HTML props', () => {
    const customProps = { title: 'cool-header' };
    const { container } = render(<AppBar {...customProps}>{''}</AppBar>);
    const headerEl = container.firstElementChild;

    expect(headerEl).toHaveAttribute('title', 'cool-header');
  });

  describe('selection', () => {
    it('disables selection on the bar and restores it inside fields via the root rule', () => {
      const { container } = render(
        <AppBar>
          <input aria-label='Search' />
        </AppBar>
      );
      const headerEl = container.firstElementChild;

      expect(headerEl).toHaveClass(
        'select-none',
        '[&_input]:select-text',
        '[&_textarea]:select-text',
        '[&_[contenteditable]]:select-text'
      );
      expect(container.querySelector('input')).toBeInTheDocument();
    });

    it('lets a consumer re-enable selection with className', () => {
      const { container } = render(
        <AppBar className='select-text'>{''}</AppBar>
      );
      const headerEl = container.firstElementChild;

      expect(headerEl).not.toHaveClass('select-none');
      expect(headerEl).toHaveClass('select-text');
    });
  });

  describe('position', () => {
    it('should be fixed by default', () => {
      const { container } = render(<AppBar>{''}</AppBar>);
      const headerEl = container.firstElementChild;

      expect(headerEl).toHaveStyle({ position: 'fixed' });
    });

    it('should be absolute when fixed is false', () => {
      const { container } = render(<AppBar fixed={false}>{''}</AppBar>);
      const headerEl = container.firstElementChild;

      expect(headerEl).toHaveStyle({ position: 'absolute' });
    });

    it('should be sticky when position is sticky and fixed is default or true', () => {
      const { container, rerender } = render(
        <AppBar position='sticky'>{''}</AppBar>
      );
      const headerEl = container.firstElementChild;

      expect(headerEl).toHaveStyle({ position: 'sticky' });

      rerender(
        <AppBar fixed position='sticky'>
          {''}
        </AppBar>
      );

      expect(headerEl).toHaveStyle({ position: 'sticky' });
    });

    it('should resolve fixed={false} with position=sticky to absolute', () => {
      const { container } = render(
        <AppBar fixed={false} position='sticky'>
          {''}
        </AppBar>
      );
      const headerEl = container.firstElementChild;

      expect(headerEl).toHaveStyle({ position: 'absolute' });
    });

    it('should keep the deprecated fixed prop working', () => {
      const { container, rerender } = render(<AppBar fixed>{''}</AppBar>);
      const headerEl = container.firstElementChild;

      expect(headerEl).toHaveStyle({ position: 'fixed' });

      rerender(<AppBar fixed={false}>{''}</AppBar>);

      expect(headerEl).toHaveStyle({ position: 'absolute' });
    });
  });
});
