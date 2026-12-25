import { fireEvent, render, waitFor } from '@testing-library/react';
import React, { createRef } from 'react';

import { ScrollView } from './ScrollView';

const getRegion = (container: HTMLElement) =>
  container.querySelector('.custom-scrollbar') as HTMLElement;

describe('<ScrollView />', () => {
  it('should render scrollview', () => {
    const { container } = render(<ScrollView />);
    const scrollView = container.firstElementChild;

    expect(scrollView).toBeInTheDocument();
  });

  it('should render the inset surface with its shadow by default', () => {
    const { container } = render(<ScrollView />);
    const scrollView = container.firstElementChild;

    expect(scrollView).toHaveClass('inset-surface');
    expect(scrollView).toHaveClass('inset-surface-shadow');
  });

  it('should drop the shadow class when shadow is false', () => {
    const { container } = render(<ScrollView shadow={false} />);
    const scrollView = container.firstElementChild;

    expect(scrollView).toHaveClass('inset-surface');
    expect(scrollView).not.toHaveClass('inset-surface-shadow');
    expect(scrollView).not.toHaveAttribute('shadow');
  });

  it('should render custom styles', () => {
    const { container } = render(
      <ScrollView style={{ backgroundColor: 'papayawhip' }} />
    );
    const scrollView = container.firstElementChild;

    expect(scrollView).toHaveAttribute(
      'style',
      'background-color: papayawhip;'
    );
  });

  it('should render children', async () => {
    const { findByText } = render(
      <ScrollView>
        <span>Cool ScrollView</span>
      </ScrollView>
    );
    const content = await findByText(/cool scrollview/i);

    expect(content).toBeInTheDocument();
  });

  it('should render custom props', () => {
    const customProps = { title: 'scrollview' };
    const { container } = render(<ScrollView {...customProps} />);
    const scrollView = container.firstElementChild;

    expect(scrollView).toHaveAttribute('title', 'scrollview');
  });

  it('should keep a custom className on the root', () => {
    const { container } = render(<ScrollView className='my-scrollview' />);
    const scrollView = container.firstElementChild;

    expect(scrollView).toHaveClass('my-scrollview');
    expect(scrollView).toHaveClass('inset-surface');
  });

  it('should hand the ref to the root element', () => {
    const ref = createRef<HTMLDivElement>();
    const { container, unmount } = render(<ScrollView ref={ref} />);

    expect(ref.current).toBe(container.firstElementChild);

    unmount();

    expect(ref.current).toBeNull();
  });

  describe('scroll region', () => {
    it('should render the inner scroll region with its classes', () => {
      const { container } = render(<ScrollView />);
      const region = getRegion(container);

      expect(region).toBeInTheDocument();
      expect(region).toHaveClass('overflow-auto');
      expect(region).toHaveClass('p-[4px]');
      expect(region).toHaveClass('box-border');
      expect(region).toHaveClass('custom-scrollbar');
    });

    it('should put accessibility attributes and tabIndex on the region, not the root', () => {
      const { container } = render(
        <ScrollView
          role='region'
          aria-label='scroll area'
          aria-labelledby='heading'
          aria-describedby='description'
          tabIndex={-1}
        />
      );
      const root = container.firstElementChild;
      const region = getRegion(container);

      expect(region).toHaveAttribute('role', 'region');
      expect(region).toHaveAttribute('aria-label', 'scroll area');
      expect(region).toHaveAttribute('aria-labelledby', 'heading');
      expect(region).toHaveAttribute('aria-describedby', 'description');
      expect(region).toHaveAttribute('tabindex', '-1');

      expect(root).not.toHaveAttribute('role');
      expect(root).not.toHaveAttribute('aria-label');
      expect(root).not.toHaveAttribute('aria-labelledby');
      expect(root).not.toHaveAttribute('aria-describedby');
      expect(root).not.toHaveAttribute('tabindex');
    });

    it('should leave the region without a tabindex when it does not overflow', () => {
      const { container } = render(<ScrollView />);
      const region = getRegion(container);

      expect(region).not.toHaveAttribute('tabindex');
    });

    it('should make the region focusable when it overflows', () => {
      const { container, rerender } = render(
        <ScrollView>
          <span>short</span>
        </ScrollView>
      );
      const region = getRegion(container);

      Object.defineProperty(region, 'scrollHeight', {
        configurable: true,
        value: 200
      });
      Object.defineProperty(region, 'clientHeight', {
        configurable: true,
        value: 100
      });

      rerender(
        <ScrollView>
          <span>much taller content</span>
        </ScrollView>
      );

      expect(getRegion(container)).toHaveAttribute('tabindex', '0');
    });

    it('should let an explicit tabIndex win even when overflowing', () => {
      const { container, rerender } = render(
        <ScrollView tabIndex={-1}>
          <span>short</span>
        </ScrollView>
      );
      const region = getRegion(container);

      Object.defineProperty(region, 'scrollHeight', {
        configurable: true,
        value: 200
      });
      Object.defineProperty(region, 'clientHeight', {
        configurable: true,
        value: 100
      });

      rerender(
        <ScrollView tabIndex={-1}>
          <span>much taller content</span>
        </ScrollView>
      );

      expect(getRegion(container)).toHaveAttribute('tabindex', '-1');
    });
  });

  describe('scrollbars prop', () => {
    const originalMatchMedia = window.matchMedia;
    const originalSupports = CSS.supports;

    type Mode = 'native' | 'css' | 'drawn';

    const setMode = (mode: Mode) => {
      const fine = mode !== 'native';
      const gecko = mode === 'drawn';
      window.matchMedia = vi.fn(
        (query: string) =>
          ({
            matches: fine && query === '(pointer: fine)',
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false
          }) as unknown as MediaQueryList
      ) as unknown as typeof window.matchMedia;
      CSS.supports = vi.fn(() => gecko) as unknown as typeof CSS.supports;
    };

    afterEach(() => {
      vi.restoreAllMocks();
      window.matchMedia = originalMatchMedia;
      CSS.supports = originalSupports;
    });

    const assertNativeDom = (container: HTMLElement) => {
      const root = container.firstElementChild as HTMLElement;
      const region = getRegion(container);

      expect(root.children).toHaveLength(1);
      expect(root.children[0]).toBe(region);
      expect(region).toHaveClass('custom-scrollbar');
      expect(root).not.toHaveAttribute('scrollbars');
      expect(region).not.toHaveAttribute('scrollbars');
      expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
      expect(
        container.querySelector(
          '.w95-scrollbar-track, .w95-scrollbar-thumb, .w95-scrollbar-button, .w95-scrollbar-corner, .w95-scrollbars-rtl, .w95-scrollbar-flat, .w95-scrollbar-hidden'
        )
      ).toBeNull();
    };

    it('should render the unchanged DOM by default', () => {
      const { container } = render(
        <ScrollView>
          <span>content</span>
        </ScrollView>
      );

      assertNativeDom(container);
    });

    it('should render the unchanged DOM for scrollbars="native"', () => {
      const { container } = render(
        <ScrollView scrollbars='native'>
          <span>content</span>
        </ScrollView>
      );

      assertNativeDom(container);
    });

    it('should render a hidden drawn overlay after the region when scrollbars="drawn"', async () => {
      setMode('drawn');
      const { container } = render(
        <ScrollView
          scrollbars='drawn'
          role='region'
          aria-label='scroll area'
          aria-labelledby='heading'
          aria-describedby='description'
          tabIndex={-1}
        />
      );
      const root = container.firstElementChild as HTMLElement;
      const region = getRegion(container);

      await waitFor(() => {
        expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
      });

      const overlay = container.querySelector(
        '[aria-hidden="true"]'
      ) as HTMLElement;

      expect(root.children).toHaveLength(2);
      expect(root.children[0]).toBe(region);
      expect(root.children[1]).toBe(overlay);
      expect(overlay).toHaveClass(
        'pointer-events-none',
        'absolute',
        'inset-0',
        'z-10',
        'select-none'
      );
      expect(overlay).toHaveStyle({ inset: '2px' });
      expect(overlay).not.toHaveClass('w95-scrollbar-flat');

      expect(region).toHaveClass('w95-scrollbar-hidden');
      expect(region).toHaveClass('custom-scrollbar');
      expect(region).toHaveAttribute('role', 'region');
      expect(region).toHaveAttribute('aria-label', 'scroll area');
      expect(region).toHaveAttribute('aria-labelledby', 'heading');
      expect(region).toHaveAttribute('aria-describedby', 'description');
      expect(region).toHaveAttribute('tabindex', '-1');

      expect(root).not.toHaveAttribute('scrollbars');
      expect(region).not.toHaveAttribute('scrollbars');
      expect(root).not.toHaveAttribute('role');
      expect(root).not.toHaveAttribute('tabindex');

      expect(overlay.querySelector('.w95-scrollbar-track')).toBeNull();
    });

    it('should draw bars and reserve 26px padding on overflow, restoring on unmount', async () => {
      setMode('drawn');
      const { container, unmount } = render(
        <ScrollView scrollbars='drawn'>
          <span>short</span>
        </ScrollView>
      );
      const root = container.firstElementChild as HTMLElement;
      const region = getRegion(container);

      await waitFor(() => {
        expect(root.children).toHaveLength(2);
      });
      expect(region.style.paddingRight).toBe('');

      Object.defineProperty(region, 'scrollHeight', {
        configurable: true,
        value: 400
      });
      Object.defineProperty(region, 'clientHeight', {
        configurable: true,
        value: 100
      });

      fireEvent.input(region);

      await waitFor(() => {
        expect(container.querySelector('.w95-scrollbar-track')).not.toBeNull();
      });

      expect(region.style.paddingRight).toBe('26px');
      expect(container.querySelector('.w95-scrollbar-thumb')).not.toBeNull();

      unmount();

      expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
      expect(container.querySelector('.w95-scrollbar-track')).toBeNull();
      expect(region).not.toHaveClass('w95-scrollbar-hidden');
      expect(region).toHaveClass('custom-scrollbar');
      expect(region.style.paddingRight).toBe('');
    });
  });
});
