// TabFrame is the port's additive wrapper (R95-42). Its tests are jsdom only,
// with no layout: they cover the ref, displayName, className, HTML attributes,
// `as`, the internal context's effect on Tabs and TabBody, and the frame +
// inner scroll div structure of TabBody inside a frame. Whether the flex layout
// fills a fixed-height parent is left to a browser test.

import { render, waitFor } from '@testing-library/react';
import React, { createRef } from 'react';

import { TabBody } from './TabBody';
import { TabFrame } from './TabFrame';
import { Tabs } from './Tabs';

describe('<TabFrame />', () => {
  describe('root element', () => {
    it('should have displayName TabFrame', () => {
      expect(TabFrame.displayName).toBe('TabFrame');
    });

    it('should forward the ref to the root element', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(
        <TabFrame ref={ref}>
          <span>frame</span>
        </TabFrame>
      );

      expect(ref.current).toBe(container.firstElementChild);
    });

    it('should merge its layout classes with a consumer className', () => {
      const { container } = render(
        <TabFrame className='my-frame'>frame</TabFrame>
      );
      const root = container.firstElementChild as HTMLElement;

      expect(root).toHaveClass(
        'flex',
        'h-full',
        'min-h-0',
        'flex-auto',
        'flex-col',
        'my-frame'
      );
    });

    it('should forward HTML attributes', () => {
      const { container } = render(
        <TabFrame id='store-frame' data-testid='frame'>
          frame
        </TabFrame>
      );
      const root = container.firstElementChild as HTMLElement;

      expect(root).toHaveAttribute('id', 'store-frame');
      expect(root).toHaveAttribute('data-testid', 'frame');
    });

    it('should not leak scrollbars or as as DOM attributes', () => {
      const { container } = render(
        <TabFrame scrollbars='drawn'>frame</TabFrame>
      );
      const root = container.firstElementChild as HTMLElement;

      expect(root.tagName).toBe('DIV');
      expect(root).not.toHaveAttribute('scrollbars');
      expect(root).not.toHaveAttribute('as');
    });

    it('should render the element named by as', () => {
      const ref = createRef<HTMLElement>();
      const { container } = render(
        <TabFrame as='section' ref={ref as React.Ref<HTMLDivElement>}>
          frame
        </TabFrame>
      );
      const root = container.firstElementChild as HTMLElement;

      expect(root.tagName).toBe('SECTION');
      expect(ref.current).toBe(root);
    });
  });

  describe('context: Tabs', () => {
    it('should make Tabs inside a frame carry shrink-0', () => {
      const { container } = render(
        <TabFrame>
          <Tabs value={0}>
            <div role='tab'>One</div>
          </Tabs>
        </TabFrame>
      );
      const list = container.querySelector('[role="tablist"]') as HTMLElement;

      expect(list).toHaveClass('relative', 'box-content', 'shrink-0');
    });

    it('should leave a standalone Tabs class string unchanged', () => {
      const { container } = render(<Tabs value={0} />);
      const list = container.querySelector('[role="tablist"]') as HTMLElement;

      expect(list.className).toBe('relative box-content');
    });
  });

  describe('context: TabBody', () => {
    it('should render the frame and an inner scroll div inside a frame', () => {
      const { container } = render(
        <TabFrame>
          <Tabs value={0}>
            <div role='tab'>One</div>
          </Tabs>
          <TabBody>
            <p>content</p>
          </TabBody>
        </TabFrame>
      );
      const tabFrame = container.firstElementChild as HTMLElement;
      const frame = container.querySelector('[role="tabpanel"]') as HTMLElement;

      expect(frame.parentElement).toBe(tabFrame);
      expect(frame).toHaveClass(
        'relative',
        'block',
        'text-[1rem]',
        'flex-auto',
        'min-h-0',
        'overflow-hidden',
        'p-0'
      );
      expect(frame).not.toHaveClass('h-full');
      expect(frame.children).toHaveLength(1);

      const scroll = frame.children[0] as HTMLElement;

      expect(scroll).toHaveClass(
        'h-full',
        'w-full',
        'overflow-auto',
        'p-[16px]',
        'custom-scrollbar'
      );
      expect(scroll).not.toHaveAttribute('role');
      expect(scroll.textContent).toBe('content');
      expect(frame.textContent).toBe('content');
    });

    it('should keep role, id, aria and the forwarded ref on the outer frame', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(
        <TabFrame>
          <TabBody
            ref={ref}
            id='store-frame-1'
            aria-labelledby='store-tab-1'
            data-testid='body'
          >
            <p>content</p>
          </TabBody>
        </TabFrame>
      );
      const frame = container.querySelector('[role="tabpanel"]') as HTMLElement;

      expect(ref.current).toBe(frame);
      expect(frame).toHaveAttribute('id', 'store-frame-1');
      expect(frame).toHaveAttribute('aria-labelledby', 'store-tab-1');
      expect(frame).toHaveAttribute('data-testid', 'body');
      expect(frame.children[0]).not.toHaveAttribute('id');
    });

    it('should keep the consumer className last on the outer frame', () => {
      const { container } = render(
        <TabFrame>
          <TabBody className='my-body'>content</TabBody>
        </TabFrame>
      );
      const frame = container.querySelector('[role="tabpanel"]') as HTMLElement;

      expect(frame).toHaveClass('my-body');
    });

    it('should render a standalone TabBody as one div with no inner wrapper', () => {
      const { container } = render(<TabBody>content</TabBody>);
      const body = container.firstElementChild as HTMLElement;

      expect(body.children).toHaveLength(0);
      expect(body).toHaveClass(
        'relative',
        'block',
        'h-full',
        'p-[16px]',
        'text-[1rem]'
      );
      expect(body).not.toHaveClass('flex-auto', 'overflow-hidden', 'p-0');
      expect(container.querySelector('.custom-scrollbar')).toBeNull();
      expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    });
  });

  describe('prop: scrollbars', () => {
    it('should render no drawn overlay by default', () => {
      const { container } = render(
        <TabFrame>
          <TabBody>content</TabBody>
        </TabFrame>
      );
      const frame = container.querySelector('[role="tabpanel"]') as HTMLElement;

      expect(frame.children).toHaveLength(1);
      expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    });

    it('should render Scrollbars after the inner scroll div when drawn', async () => {
      // Scrollbars only draws in its "drawn" mode (Firefox); force that mode
      // the same way the ScrollView spec does.
      const originalMatchMedia = window.matchMedia;
      const originalSupports = CSS.supports;
      window.matchMedia = vi.fn(
        (query: string) =>
          ({
            matches: query === '(pointer: fine)',
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false
          }) as unknown as MediaQueryList
      ) as unknown as typeof window.matchMedia;
      CSS.supports = vi.fn(() => true) as unknown as typeof CSS.supports;

      try {
        const { container } = render(
          <TabFrame scrollbars='drawn'>
            <TabBody>content</TabBody>
          </TabFrame>
        );
        const frame = container.querySelector(
          '[role="tabpanel"]'
        ) as HTMLElement;
        const scroll = frame.children[0] as HTMLElement;

        await waitFor(() => {
          expect(frame.children).toHaveLength(2);
        });

        const overlay = frame.children[1] as HTMLElement;

        expect(scroll).toHaveClass('overflow-auto', 'custom-scrollbar');
        expect(overlay).toHaveAttribute('aria-hidden', 'true');
        expect(overlay).toHaveClass(
          'pointer-events-none',
          'absolute',
          'inset-0',
          'z-10',
          'select-none'
        );
        expect(overlay.style.inset).toBe('');
      } finally {
        vi.restoreAllMocks();
        window.matchMedia = originalMatchMedia;
        CSS.supports = originalSupports;
      }
    });
  });
});
