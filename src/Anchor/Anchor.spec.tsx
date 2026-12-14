import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Anchor } from './Anchor';

describe('<Anchor />', () => {
  it('should render a real anchor', () => {
    const { container } = render(<Anchor href='http://yoda.com' />);
    const anchorEl = container.firstElementChild;

    expect(anchorEl?.tagName).toBe('A');
  });

  it('should render href', () => {
    const { container } = render(<Anchor href='http://yoda.com' />);
    const anchorEl = container.firstElementChild;

    expect(anchorEl).toHaveAttribute('href', 'http://yoda.com');
  });

  it('should render children', () => {
    const { container } = render(<Anchor href=''>You shall pass</Anchor>);
    const anchorEl = container.firstElementChild;

    expect(anchorEl).toHaveTextContent('You shall pass');
  });

  it('should render custom style', () => {
    const { container } = render(
      <Anchor href='' style={{ color: 'papayawhip' }} />
    );
    const anchorEl = container.firstElementChild;

    expect(anchorEl).toHaveAttribute('style', 'color: papayawhip;');
  });

  it('should render custom props', () => {
    const customProps = { target: '_blank' };
    const { container } = render(<Anchor href='' {...customProps} />);
    const anchorEl = container.firstElementChild;

    expect(anchorEl).toHaveAttribute('target', '_blank');
  });

  it('should merge a custom className after the base classes', () => {
    const { container } = render(<Anchor href='' className='custom-anchor' />);
    const anchorEl = container.firstElementChild as HTMLAnchorElement;

    expect(anchorEl).toHaveClass('text-anchor');
    expect(anchorEl.className.endsWith('custom-anchor')).toBe(true);
  });

  it('should mark the visited colour', () => {
    const { container } = render(<Anchor href='' />);
    const anchorEl = container.firstElementChild;

    expect(anchorEl).toHaveClass('visited:text-anchor-visited');
  });

  describe('prop: underline', () => {
    it('should be underlined by default', () => {
      const { container } = render(<Anchor href='' />);
      const anchorEl = container.firstElementChild;

      expect(anchorEl).toHaveClass('underline');
      expect(anchorEl).not.toHaveClass('no-underline');
    });

    it('should drop the underline when false', () => {
      const { container } = render(<Anchor href='' underline={false} />);
      const anchorEl = container.firstElementChild;

      expect(anchorEl).toHaveClass('no-underline');
      expect(anchorEl).not.toHaveClass('underline');
    });
  });

  describe('ref', () => {
    it('forwards the ref to the anchor and clears it on unmount', () => {
      const anchorRef = createRef<HTMLAnchorElement>();
      const { container, unmount } = render(<Anchor href='' ref={anchorRef} />);

      expect(anchorRef.current).toBe(container.querySelector('a'));

      unmount();

      expect(anchorRef.current).toBeNull();
    });
  });
});
