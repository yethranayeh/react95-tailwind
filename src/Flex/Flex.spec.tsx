import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Flex } from './Flex';

describe('<Flex />', () => {
  it('should render a div with the default flex classes and no inline spacing', () => {
    const { container } = render(<Flex />);
    const flexEl = container.firstElementChild;

    expect(flexEl?.tagName).toBe('DIV');
    expect(flexEl).toHaveClass(
      'flex',
      'flex-row',
      'flex-nowrap',
      'justify-start',
      'items-start',
      'content-start'
    );
    expect((flexEl as HTMLElement).style.gap).toBe('');
    expect((flexEl as HTMLElement).style.padding).toBe('');
    expect(flexEl?.getAttribute('style')).toBeNull();
  });

  it('should render children', () => {
    const { getByText } = render(<Flex>content</Flex>);

    expect(getByText('content')).toBeInTheDocument();
  });

  describe('prop: direction', () => {
    it.each([
      ['row', 'flex-row'],
      ['column', 'flex-col']
    ] as const)('maps %s to %s', (direction, expectedClass) => {
      const { container } = render(<Flex direction={direction} />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveClass(expectedClass);
    });
  });

  describe('prop: wrap', () => {
    it.each([
      ['wrap', 'flex-wrap'],
      ['nowrap', 'flex-nowrap']
    ] as const)('maps %s to %s', (wrap, expectedClass) => {
      const { container } = render(<Flex wrap={wrap} />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveClass(expectedClass);
    });
  });

  describe('prop: justify', () => {
    it.each([
      ['flex-start', 'justify-start'],
      ['flex-end', 'justify-end'],
      ['center', 'justify-center'],
      ['space-between', 'justify-between'],
      ['space-around', 'justify-around']
    ] as const)('maps %s to %s', (justify, expectedClass) => {
      const { container } = render(<Flex justify={justify} />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveClass(expectedClass);
    });
  });

  describe('prop: align', () => {
    it.each([
      ['flex-start', 'items-start'],
      ['flex-end', 'items-end'],
      ['center', 'items-center'],
      ['baseline', 'items-baseline'],
      ['stretch', 'items-stretch']
    ] as const)('maps %s to %s', (align, expectedClass) => {
      const { container } = render(<Flex align={align} />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveClass(expectedClass);
    });
  });

  describe('prop: alignContent', () => {
    it.each([
      ['flex-start', 'content-start'],
      ['flex-end', 'content-end'],
      ['center', 'content-center'],
      ['space-between', 'content-between'],
      ['space-around', 'content-around'],
      ['stretch', 'content-stretch']
    ] as const)('maps %s to %s', (alignContent, expectedClass) => {
      const { container } = render(<Flex alignContent={alignContent} />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveClass(expectedClass);
    });
  });

  describe('prop: gap', () => {
    it('sets a number gap in px', () => {
      const { container } = render(<Flex gap={8} />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveStyle({ gap: '8px' });
    });

    it('passes a string gap through unchanged', () => {
      const { container } = render(<Flex gap='var(--space-8)' />);
      const flexEl = container.firstElementChild;

      expect((flexEl as HTMLElement).style.gap).toBe('var(--space-8)');
    });

    it('sets zero as 0px', () => {
      const { container } = render(<Flex gap={0} />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveStyle({ gap: '0px' });
    });
  });

  describe('prop: padding', () => {
    it('sets a number padding in px', () => {
      const { container } = render(<Flex padding={12} />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveStyle({ padding: '12px' });
    });

    it('passes a multi-value string through unchanged', () => {
      const { container } = render(<Flex padding='3px 5px 2px' />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveStyle({ padding: '3px 5px 2px' });
    });

    it('sets zero as 0px', () => {
      const { container } = render(<Flex padding={0} />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveStyle({ padding: '0px' });
    });
  });

  describe('prop: grow', () => {
    it('adds grow classes when true', () => {
      const { container } = render(<Flex grow />);
      const flexEl = container.firstElementChild;

      expect(flexEl).toHaveClass('flex-1', 'min-w-0', 'min-h-0');
    });

    it('adds no flex class when false', () => {
      const { container } = render(<Flex grow={false} />);
      const flexEl = container.firstElementChild;

      expect(flexEl).not.toHaveClass('flex-1', 'min-w-0', 'min-h-0');
    });
  });

  describe('prop: as', () => {
    it('renders the given element and does not leak the as attribute', () => {
      const { container } = render(<Flex as='section' />);
      const flexEl = container.firstElementChild;

      expect(flexEl?.tagName).toBe('SECTION');
      expect(flexEl).not.toHaveAttribute('as');
    });
  });

  it('merges className last so consumer utilities override defaults', () => {
    const { container } = render(<Flex className='flex-col my-flex' />);
    const flexEl = container.firstElementChild;

    expect(flexEl).toHaveClass('flex-col');
    expect(flexEl).toHaveClass('my-flex');
    expect(flexEl).not.toHaveClass('flex-row');
  });

  it('merges style with user style winning', () => {
    const { container } = render(
      <Flex gap={8} padding={4} style={{ gap: '2px', color: 'red' }} />
    );
    const flexEl = container.firstElementChild;

    expect(flexEl).toHaveStyle({
      gap: '2px',
      padding: '4px',
      color: 'rgb(255, 0, 0)'
    });
  });

  it('forwards HTML and data attributes', () => {
    const { container } = render(
      <Flex data-testid='flex' title='potatoe' aria-label='layout' />
    );
    const flexEl = container.firstElementChild;

    expect(flexEl).toHaveAttribute('data-testid', 'flex');
    expect(flexEl).toHaveAttribute('title', 'potatoe');
    expect(flexEl).toHaveAttribute('aria-label', 'layout');
  });

  describe('ref', () => {
    it('forwards the ref to the root element and clears it on unmount', () => {
      const flexRef = createRef<HTMLDivElement>();
      const { unmount } = render(<Flex ref={flexRef} />);

      expect(flexRef.current?.tagName).toBe('DIV');

      unmount();

      expect(flexRef.current).toBeNull();
    });
  });
});
