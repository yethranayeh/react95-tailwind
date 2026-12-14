// Ported from the inherited suite in the Tailwind era: plain `render`, no
// ThemeProvider and no style rules.
//
// The reference suite only covered the mouse callbacks, so this file pins the
// whole contract of the port: the ARIA hierarchy, selection and expansion in
// both modes, the roving tabindex and the keyboard model (arrows, Home/End,
// Enter and space, typeahead), disabled nodes, and the callback payloads.
//
// jsdom toggles a `<details>` on a summary click, so open state is read from
// `aria-expanded` rather than from the `open` attribute.

import { act, fireEvent, render, within } from '@testing-library/react';
import React, { createRef, useState } from 'react';

import { TreeView } from './TreeView';

const categories = [
  {
    id: 'beverages',
    label: 'Beverages',
    icon: <>🥤</>,
    items: [
      {
        id: 'juices',
        label: 'Juices',
        icon: <>🧃</>,
        items: [
          { id: 'apple-juice', label: 'Apple juice', icon: <>🍎</> },
          { id: 'orange-juice', label: 'Orange juice', icon: <>🍊</> },
          { id: 'strawberry-juice', label: 'Strawberry juice', icon: <>🍓</> }
        ]
      },
      {
        id: 'coffee',
        label: 'Coffee',
        icon: <>☕</>,
        items: [
          { id: 'latte', label: 'Latte', icon: <>☕</> },
          { id: 'espresso', label: 'Espresso', icon: <>☕</> }
        ]
      }
    ]
  },
  {
    id: 'dairy',
    label: 'Dairy',
    icon: <>🧈</>,
    items: [
      {
        id: 'cheeses',
        label: 'Cheeses',
        icon: <>🧀</>,
        items: [
          { id: 'goat-cheese', label: 'Goat cheese', icon: <>🧀</> },
          { id: 'camembert-cheese', label: 'Camembert', icon: <>🧀</> },
          { id: 'cheddar-cheese', label: 'Cheddar', icon: <>🧀</> }
        ]
      },
      {
        id: 'milk',
        label: 'Milk',
        icon: <>🥛</>,
        items: [
          { id: 'cow-milk', label: 'Cow Milk', icon: <>🐄</> },
          { id: 'soya-milk', label: 'Soya milk', icon: <>🥛</> },
          { id: 'oat-milk', label: 'Oat milk', icon: <>🥛</> }
        ]
      }
    ]
  }
];

/** Flat leaves: typeahead without branches in the way. One label is lowercase. */
const tastes = [
  { id: 'apple', label: 'Apple', icon: <>🍎</> },
  { id: 'banana', label: 'banana', icon: <>🍌</> },
  { id: 'blueberry', label: 'Blueberry', icon: <>🫐</> },
  { id: 'cherry', label: 'Cherry', icon: <>🍒</> },
  { id: 'lemon', label: 'Lemon', icon: <>🍋</> }
];

/** Flat leaves with one disabled node in the middle. */
const snacks = [
  { id: 'apple', label: 'Apple', icon: <>🍎</> },
  { id: 'banana', label: 'Banana', icon: <>🍌</>, disabled: true },
  { id: 'blueberry', label: 'Blueberry', icon: <>🫐</> },
  { id: 'cherry', label: 'Cherry', icon: <>🍒</> }
];

/** Number ids: the callbacks must receive numbers, not strings. */
const numbers = [
  {
    id: 1,
    label: 'Fruit',
    icon: <>🍇</>,
    items: [
      { id: 2, label: 'Apple', icon: <>🍎</> },
      { id: 3, label: 'Banana', icon: <>🍌</> }
    ]
  },
  {
    id: 4,
    label: 'Vegetables',
    icon: <>🥕</>,
    items: [{ id: 5, label: 'Carrot', icon: <>🥕</> }]
  }
];

/** A node's treeitem and its control: the leaf's button, or the branch's summary. */
const nodeOf = (container: HTMLElement, label: string) => {
  const text = within(container).getByText(label);
  const item = text.closest<HTMLElement>('[role="treeitem"]');
  const control = text.closest<HTMLElement>('button, summary');

  if (item === null || control === null) {
    throw new Error(`"${label}" is not inside a tree node control`);
  }

  return { item, control };
};

/** The node controls carrying the roving tab stop. */
const tabStops = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[tabindex="0"]'));

/** `focus()` updates the tree's roving state, so it runs in `act`. */
const focus = (element: HTMLElement) => {
  act(() => {
    element.focus();
  });
};

const activeElement = () => document.activeElement as HTMLElement;

const keyDown = (element: HTMLElement, key: string) =>
  fireEvent.keyDown(element, { key });

describe('<TreeView />', () => {
  describe('rendering and ARIA', () => {
    it('renders a tree of treeitems, a group per open branch, and is named TreeView', () => {
      const { container } = render(
        <TreeView tree={categories} defaultExpanded={['beverages', 'juices']} />
      );
      const root = container.querySelector('ul');

      expect(root).toBe(container.firstElementChild);
      expect(root).toHaveAttribute('role', 'tree');
      expect(container.querySelectorAll('[role="treeitem"]')).toHaveLength(7);
      expect(
        container.querySelectorAll('ul[role="tree"] ul[role="group"]')
      ).toHaveLength(2);
      expect(TreeView.displayName).toBe('TreeView');
    });

    it('states each node level, position among its siblings and sibling count', () => {
      const { container } = render(
        <TreeView tree={categories} defaultExpanded={['beverages', 'juices']} />
      );
      const at = (label: string) => {
        const { item } = nodeOf(container, label);

        return [
          item.getAttribute('aria-level'),
          item.getAttribute('aria-posinset'),
          item.getAttribute('aria-setsize')
        ];
      };

      expect(at('Beverages')).toEqual(['1', '1', '2']);
      expect(at('Dairy')).toEqual(['1', '2', '2']);
      expect(at('Juices')).toEqual(['2', '1', '2']);
      expect(at('Coffee')).toEqual(['2', '2', '2']);
      expect(at('Apple juice')).toEqual(['3', '1', '3']);
      expect(at('Strawberry juice')).toEqual(['3', '3', '3']);
    });

    it('marks branches expanded or collapsed, leaves as neither, and only the selection as selected', () => {
      const { container } = render(
        <TreeView
          tree={categories}
          defaultExpanded={['beverages', 'coffee']}
          defaultSelected='beverages'
        />
      );
      const beverages = nodeOf(container, 'Beverages').item;
      const coffee = nodeOf(container, 'Coffee').item;
      const dairy = nodeOf(container, 'Dairy').item;
      const latte = nodeOf(container, 'Latte').item;

      expect(beverages).toHaveAttribute('aria-expanded', 'true');
      expect(coffee).toHaveAttribute('aria-expanded', 'true');
      expect(dairy).toHaveAttribute('aria-expanded', 'false');
      expect(latte).not.toHaveAttribute('aria-expanded');

      expect(beverages).toHaveAttribute('aria-selected', 'true');
      expect(coffee).toHaveAttribute('aria-selected', 'false');
      expect(dairy).toHaveAttribute('aria-selected', 'false');
      expect(latte).toHaveAttribute('aria-selected', 'false');
    });

    it('forwards className, style and ref to the root list and hides the icons', () => {
      const treeRef = createRef<HTMLUListElement>();
      const { container } = render(
        <TreeView
          ref={treeRef}
          tree={categories}
          className='custom-tree'
          style={{ marginTop: 12 }}
        />
      );
      const root = container.querySelector('ul') as HTMLUListElement;
      const icons = container.querySelectorAll('span[aria-hidden]');

      expect(treeRef.current).toBe(root);
      expect(root).toHaveClass('tree-view');
      expect(root.className.endsWith('custom-tree')).toBe(true);
      expect(root).toHaveStyle({ marginTop: '12px' });

      // Both branches are collapsed, so only their two icons are rendered.
      expect(icons).toHaveLength(2);
      expect(icons[0]).toHaveTextContent('🥤');
    });
  });

  describe('prop: selected and defaultSelected', () => {
    it('selects a clicked leaf, reports it once, and moves the uncontrolled selection', () => {
      const onNodeSelect = vi.fn();
      const { container } = render(
        <TreeView
          tree={categories}
          defaultExpanded={['beverages', 'juices']}
          defaultSelected='apple-juice'
          onNodeSelect={onNodeSelect}
        />
      );

      expect(nodeOf(container, 'Apple juice').item).toHaveAttribute(
        'aria-selected',
        'true'
      );

      fireEvent.click(nodeOf(container, 'Orange juice').control);

      expect(onNodeSelect).toHaveBeenCalledTimes(1);
      expect(onNodeSelect.mock.calls[0][0].type).toBe('click');
      expect(onNodeSelect.mock.calls[0][1]).toBe('orange-juice');

      expect(nodeOf(container, 'Orange juice').item).toHaveAttribute(
        'aria-selected',
        'true'
      );
      expect(nodeOf(container, 'Apple juice').item).toHaveAttribute(
        'aria-selected',
        'false'
      );
    });

    it('lets a controlled selected win, and still reports the click', () => {
      const onNodeSelect = vi.fn();
      const { container } = render(
        <TreeView tree={categories} selected='dairy' onNodeSelect={onNodeSelect} />
      );

      fireEvent.click(nodeOf(container, 'Beverages').control);

      expect(onNodeSelect).toHaveBeenCalledTimes(1);
      expect(onNodeSelect.mock.calls[0][1]).toBe('beverages');
      expect(nodeOf(container, 'Dairy').item).toHaveAttribute(
        'aria-selected',
        'true'
      );
      expect(nodeOf(container, 'Beverages').item).toHaveAttribute(
        'aria-selected',
        'false'
      );
    });
  });

  describe('prop: expanded and defaultExpanded', () => {
    it('selects and toggles a clicked branch, reporting both with the click event', () => {
      const onNodeSelect = vi.fn();
      const onNodeToggle = vi.fn();
      const { container } = render(
        <TreeView
          tree={categories}
          defaultExpanded={['dairy']}
          onNodeSelect={onNodeSelect}
          onNodeToggle={onNodeToggle}
        />
      );

      // defaultExpanded is rendered open.
      expect(nodeOf(container, 'Cheeses').control).toBeInTheDocument();
      expect(within(container).queryByText('Juices')).toBeNull();

      fireEvent.click(nodeOf(container, 'Beverages').control);

      expect(onNodeSelect).toHaveBeenCalledTimes(1);
      expect(onNodeSelect.mock.calls[0][0].type).toBe('click');
      expect(onNodeSelect.mock.calls[0][1]).toBe('beverages');
      expect(onNodeToggle).toHaveBeenCalledTimes(1);
      expect(onNodeToggle.mock.calls[0][0].type).toBe('click');
      expect(onNodeToggle.mock.calls[0][1]).toEqual(['dairy', 'beverages']);

      const beverages = nodeOf(container, 'Beverages').item;
      expect(beverages).toHaveAttribute('aria-expanded', 'true');
      expect(nodeOf(container, 'Juices').control).toBeInTheDocument();

      fireEvent.click(nodeOf(container, 'Beverages').control);

      expect(onNodeToggle).toHaveBeenCalledTimes(2);
      expect(onNodeToggle.mock.calls[1][1]).toEqual(['dairy']);
      expect(beverages).toHaveAttribute('aria-expanded', 'false');
      expect(within(container).queryByText('Juices')).toBeNull();
    });

    it('renders exactly the groups a controlled expanded names, ignoring its own state', () => {
      const onNodeToggle = vi.fn();
      const { container, rerender } = render(
        <TreeView
          tree={categories}
          expanded={['dairy']}
          onNodeToggle={onNodeToggle}
        />
      );

      expect(nodeOf(container, 'Cheeses').control).toBeInTheDocument();
      expect(within(container).queryByText('Juices')).toBeNull();

      fireEvent.click(nodeOf(container, 'Beverages').control);

      expect(onNodeToggle).toHaveBeenCalledTimes(1);
      expect(onNodeToggle.mock.calls[0][1]).toEqual(['dairy', 'beverages']);
      // The parent ignored the callback, so the branch stays collapsed.
      expect(nodeOf(container, 'Beverages').item).toHaveAttribute(
        'aria-expanded',
        'false'
      );
      expect(within(container).queryByText('Juices')).toBeNull();

      rerender(
        <TreeView
          tree={categories}
          expanded={['dairy', 'beverages']}
          onNodeToggle={onNodeToggle}
        />
      );

      expect(nodeOf(container, 'Beverages').item).toHaveAttribute(
        'aria-expanded',
        'true'
      );
      expect(nodeOf(container, 'Juices').control).toBeInTheDocument();
    });
  });

  describe('generic ids', () => {
    it('reports number ids as numbers for selection and expansion', () => {
      const onNodeSelect = vi.fn();
      const onNodeToggle = vi.fn();
      const { container } = render(
        <TreeView
          tree={numbers}
          defaultExpanded={[1]}
          defaultSelected={2}
          onNodeSelect={onNodeSelect}
          onNodeToggle={onNodeToggle}
        />
      );

      expect(nodeOf(container, 'Apple').item).toHaveAttribute(
        'aria-selected',
        'true'
      );

      fireEvent.click(nodeOf(container, 'Banana').control);
      fireEvent.click(nodeOf(container, 'Vegetables').control);

      expect(onNodeSelect.mock.calls[0][1]).toBe(3);
      expect(onNodeToggle.mock.calls[0][1]).toEqual([1, 4]);
      expect(
        onNodeToggle.mock.calls[0][1].every(
          (id: unknown) => typeof id === 'number'
        )
      ).toBe(true);
    });
  });

  describe('prop: disabled', () => {
    it('disables the whole tree: no callbacks, every node aria-disabled, no tab stop', () => {
      const onNodeSelect = vi.fn();
      const onNodeToggle = vi.fn();
      const { container } = render(
        <TreeView
          tree={categories}
          disabled
          onNodeSelect={onNodeSelect}
          onNodeToggle={onNodeToggle}
        />
      );
      const beverages = nodeOf(container, 'Beverages');

      fireEvent.click(beverages.control);
      fireEvent.click(nodeOf(container, 'Dairy').control);

      expect(onNodeSelect).not.toHaveBeenCalled();
      expect(onNodeToggle).not.toHaveBeenCalled();

      Array.from(container.querySelectorAll('[role="treeitem"]')).forEach(
        (item) => {
          expect(item).toHaveAttribute('aria-disabled', 'true');
        }
      );
      expect(tabStops(container)).toHaveLength(0);

      // Reaching a disabled node by focus does not revive the keyboard either.
      focus(beverages.control);
      keyDown(beverages.control, 'ArrowDown');
      keyDown(beverages.control, 'b');

      expect(tabStops(container)).toHaveLength(0);
      expect(onNodeSelect).not.toHaveBeenCalled();
      expect(onNodeToggle).not.toHaveBeenCalled();
    });

    it('disables only the subtree of a disabled item', () => {
      const onNodeSelect = vi.fn();
      const onNodeToggle = vi.fn();
      const tree = categories.map((item, index) =>
        index === 0 ? { ...item, disabled: true } : item
      );

      const { container } = render(
        <TreeView
          tree={tree}
          defaultExpanded={['beverages', 'juices']}
          onNodeSelect={onNodeSelect}
          onNodeToggle={onNodeToggle}
        />
      );

      ['Beverages', 'Juices', 'Apple juice'].forEach((label) => {
        expect(nodeOf(container, label).item).toHaveAttribute(
          'aria-disabled',
          'true'
        );
      });
      expect(nodeOf(container, 'Dairy').item).not.toHaveAttribute(
        'aria-disabled'
      );

      fireEvent.click(nodeOf(container, 'Beverages').control);
      fireEvent.click(nodeOf(container, 'Apple juice').control);

      expect(onNodeSelect).not.toHaveBeenCalled();
      expect(onNodeToggle).not.toHaveBeenCalled();

      fireEvent.click(nodeOf(container, 'Dairy').control);

      expect(onNodeSelect).toHaveBeenCalledTimes(1);
      expect(onNodeSelect.mock.calls[0][1]).toBe('dairy');
      expect(onNodeToggle).toHaveBeenCalledTimes(1);
      expect(nodeOf(container, 'Dairy').item).toHaveAttribute(
        'aria-expanded',
        'true'
      );
    });

    it('skips a disabled node with the arrows and with typeahead', () => {
      const { container } = render(<TreeView tree={snacks} />);
      const apple = nodeOf(container, 'Apple');
      const banana = nodeOf(container, 'Banana');
      const blueberry = nodeOf(container, 'Blueberry');

      expect(banana.item).toHaveAttribute('aria-disabled', 'true');
      expect(banana.control).toHaveAttribute('tabindex', '-1');

      focus(apple.control);
      keyDown(apple.control, 'b');
      expect(blueberry.control).toHaveFocus();

      focus(apple.control);
      keyDown(apple.control, 'ArrowDown');
      expect(blueberry.control).toHaveFocus();
      expect(banana.control).not.toHaveFocus();
    });
  });

  describe('roving tabindex', () => {
    it('keeps exactly one tab stop, on the first enabled visible node, and moves it with focus', () => {
      const { container } = render(<TreeView tree={categories} />);
      const beverages = nodeOf(container, 'Beverages');
      const dairy = nodeOf(container, 'Dairy');

      expect(beverages.control).toHaveAttribute('tabindex', '0');
      expect(dairy.control).toHaveAttribute('tabindex', '-1');
      expect(tabStops(container)).toEqual([beverages.control]);

      focus(dairy.control);

      expect(dairy.control).toHaveFocus();
      expect(tabStops(container)).toEqual([dairy.control]);
      expect(beverages.control).toHaveAttribute('tabindex', '-1');
    });

    it('leaves the children of a collapsed branch out of the tab order', () => {
      const { container } = render(<TreeView tree={categories} />);

      expect(within(container).queryByText('Cheeses')).toBeNull();
      expect(within(container).queryByText('Latte')).toBeNull();
      expect(container.querySelectorAll('[role="treeitem"]')).toHaveLength(2);
      // Only the two summaries are in the tab order at all.
      expect(container.querySelectorAll('[tabindex]')).toHaveLength(2);
    });
  });

  describe('keyboard: arrows', () => {
    it('walks the visible nodes with ArrowDown and ArrowUp without wrapping, and jumps with Home and End', () => {
      const { container } = render(
        <TreeView tree={categories} defaultExpanded={['beverages', 'juices']} />
      );
      const order = [
        'Beverages',
        'Juices',
        'Apple juice',
        'Orange juice',
        'Strawberry juice',
        'Coffee',
        'Dairy'
      ];

      focus(nodeOf(container, 'Beverages').control);

      order.slice(1).forEach((label) => {
        expect(keyDown(activeElement(), 'ArrowDown')).toBe(false);
        expect(nodeOf(container, label).control).toHaveFocus();
      });

      // No wrap at the last node, and no wrap back to the first.
      expect(keyDown(activeElement(), 'ArrowDown')).toBe(false);
      expect(nodeOf(container, 'Dairy').control).toHaveFocus();

      expect(keyDown(activeElement(), 'ArrowUp')).toBe(false);
      expect(nodeOf(container, 'Coffee').control).toHaveFocus();

      keyDown(activeElement(), 'Home');
      expect(nodeOf(container, 'Beverages').control).toHaveFocus();

      expect(keyDown(activeElement(), 'ArrowUp')).toBe(false);
      expect(nodeOf(container, 'Beverages').control).toHaveFocus();

      keyDown(activeElement(), 'End');
      expect(nodeOf(container, 'Dairy').control).toHaveFocus();
    });

    it('skips the children of a collapsed branch and includes those of an open one', () => {
      const closed = render(<TreeView tree={categories} />);
      const closedBeverages = nodeOf(closed.container, 'Beverages');

      focus(closedBeverages.control);
      keyDown(closedBeverages.control, 'ArrowDown');

      expect(nodeOf(closed.container, 'Dairy').control).toHaveFocus();

      const open = render(
        <TreeView tree={categories} defaultExpanded={['beverages']} />
      );
      const openBeverages = nodeOf(open.container, 'Beverages');

      focus(openBeverages.control);
      keyDown(openBeverages.control, 'ArrowDown');

      expect(nodeOf(open.container, 'Juices').control).toHaveFocus();
    });
  });

  describe('keyboard: ArrowRight', () => {
    it('expands a collapsed branch without selecting it', () => {
      const onNodeSelect = vi.fn();
      const onNodeToggle = vi.fn();
      const { container } = render(
        <TreeView
          tree={categories}
          onNodeSelect={onNodeSelect}
          onNodeToggle={onNodeToggle}
        />
      );
      const beverages = nodeOf(container, 'Beverages');

      focus(beverages.control);
      expect(beverages.item).toHaveAttribute('aria-expanded', 'false');

      expect(keyDown(beverages.control, 'ArrowRight')).toBe(false);

      expect(onNodeToggle).toHaveBeenCalledTimes(1);
      expect(onNodeToggle.mock.calls[0][0].type).toBe('keydown');
      expect(onNodeToggle.mock.calls[0][1]).toEqual(['beverages']);
      expect(onNodeSelect).not.toHaveBeenCalled();
      expect(beverages.item).toHaveAttribute('aria-expanded', 'true');
      expect(nodeOf(container, 'Juices').control).toBeInTheDocument();
    });

    it('moves into the first enabled child of an open branch, and a leaf ignores it', () => {
      const { container } = render(
        <TreeView tree={categories} defaultExpanded={['beverages', 'juices']} />
      );

      focus(nodeOf(container, 'Beverages').control);

      expect(keyDown(activeElement(), 'ArrowRight')).toBe(false);
      expect(nodeOf(container, 'Juices').control).toHaveFocus();
      expect(tabStops(container)).toEqual([nodeOf(container, 'Juices').control]);

      focus(nodeOf(container, 'Apple juice').control);

      expect(keyDown(activeElement(), 'ArrowRight')).toBe(true);
      expect(nodeOf(container, 'Apple juice').control).toHaveFocus();
    });
  });

  describe('keyboard: ArrowLeft', () => {
    it('collapses an open branch without changing the selection', () => {
      const onNodeSelect = vi.fn();
      const onNodeToggle = vi.fn();
      const { container } = render(
        <TreeView
          tree={categories}
          defaultExpanded={['beverages']}
          onNodeSelect={onNodeSelect}
          onNodeToggle={onNodeToggle}
        />
      );
      const beverages = nodeOf(container, 'Beverages');

      focus(beverages.control);

      expect(keyDown(beverages.control, 'ArrowLeft')).toBe(false);

      expect(onNodeToggle).toHaveBeenCalledTimes(1);
      expect(onNodeToggle.mock.calls[0][0].type).toBe('keydown');
      expect(onNodeToggle.mock.calls[0][1]).toEqual([]);
      expect(onNodeSelect).not.toHaveBeenCalled();
      expect(beverages.item).toHaveAttribute('aria-expanded', 'false');
      expect(tabStops(container)).toEqual([beverages.control]);
    });

    it('moves a child to its parent, and a collapsed root node does nothing', () => {
      const onNodeToggle = vi.fn();
      const { container } = render(
        <TreeView
          tree={categories}
          defaultExpanded={['beverages', 'juices']}
          onNodeToggle={onNodeToggle}
        />
      );

      focus(nodeOf(container, 'Apple juice').control);

      expect(keyDown(activeElement(), 'ArrowLeft')).toBe(false);
      expect(nodeOf(container, 'Juices').control).toHaveFocus();
      expect(tabStops(container)).toEqual([nodeOf(container, 'Juices').control]);

      focus(nodeOf(container, 'Dairy').control);

      expect(keyDown(activeElement(), 'ArrowLeft')).toBe(true);
      expect(nodeOf(container, 'Dairy').control).toHaveFocus();
      expect(onNodeToggle).not.toHaveBeenCalled();
    });
  });

  describe('keyboard: Enter and space', () => {
    it('activates the focused leaf through its own click, exactly once, and prevents the default', () => {
      const onNodeSelect = vi.fn();
      const { container } = render(
        <TreeView
          tree={categories}
          defaultExpanded={['beverages', 'juices']}
          onNodeSelect={onNodeSelect}
        />
      );

      focus(nodeOf(container, 'Apple juice').control);

      expect(keyDown(activeElement(), 'Enter')).toBe(false);
      expect(onNodeSelect).toHaveBeenCalledTimes(1);
      expect(onNodeSelect.mock.calls[0][0].type).toBe('click');
      expect(onNodeSelect.mock.calls[0][1]).toBe('apple-juice');

      expect(keyDown(activeElement(), ' ')).toBe(false);
      expect(onNodeSelect).toHaveBeenCalledTimes(2);
      expect(onNodeSelect.mock.calls[1][0].type).toBe('click');
      expect(onNodeSelect.mock.calls[1][1]).toBe('apple-juice');
    });

    it('selects and toggles a focused branch once each, and never activates a disabled node', () => {
      const onNodeSelect = vi.fn();
      const onNodeToggle = vi.fn();
      const { container } = render(
        <TreeView
          tree={categories}
          onNodeSelect={onNodeSelect}
          onNodeToggle={onNodeToggle}
        />
      );
      const beverages = nodeOf(container, 'Beverages');

      focus(beverages.control);

      expect(keyDown(beverages.control, 'Enter')).toBe(false);
      expect(onNodeSelect).toHaveBeenCalledTimes(1);
      expect(onNodeSelect.mock.calls[0][1]).toBe('beverages');
      expect(onNodeToggle).toHaveBeenCalledTimes(1);
      expect(onNodeToggle.mock.calls[0][1]).toEqual(['beverages']);
      expect(beverages.item).toHaveAttribute('aria-expanded', 'true');

      expect(keyDown(beverages.control, ' ')).toBe(false);
      expect(onNodeSelect).toHaveBeenCalledTimes(2);
      expect(onNodeToggle).toHaveBeenCalledTimes(2);
      expect(beverages.item).toHaveAttribute('aria-expanded', 'false');

      const onDisabledSelect = vi.fn();
      const disabled = render(
        <TreeView tree={snacks} onNodeSelect={onDisabledSelect} />
      );
      const banana = nodeOf(disabled.container, 'Banana');

      focus(banana.control);
      keyDown(banana.control, 'Enter');
      keyDown(banana.control, ' ');

      expect(onDisabledSelect).not.toHaveBeenCalled();
    });
  });

  describe('keyboard: typeahead', () => {
    it('focuses the next node whose label starts with the typed character, ignoring case', () => {
      const { container } = render(<TreeView tree={tastes} />);

      focus(nodeOf(container, 'Apple').control);
      keyDown(activeElement(), 'B');

      expect(nodeOf(container, 'banana').control).toHaveFocus();
      expect(nodeOf(container, 'Apple').control).not.toHaveFocus();
    });

    it('cycles with a repeated character and starts a new search with a different one', () => {
      const { container } = render(<TreeView tree={tastes} />);

      focus(nodeOf(container, 'Apple').control);

      keyDown(activeElement(), 'b');
      expect(nodeOf(container, 'banana').control).toHaveFocus();

      keyDown(activeElement(), 'b');
      expect(nodeOf(container, 'Blueberry').control).toHaveFocus();

      keyDown(activeElement(), 'c');
      expect(nodeOf(container, 'Cherry').control).toHaveFocus();
    });

    it('matches a multi-character prefix', () => {
      const { container } = render(<TreeView tree={tastes} />);

      focus(nodeOf(container, 'Apple').control);

      keyDown(activeElement(), 'b');
      expect(nodeOf(container, 'banana').control).toHaveFocus();

      keyDown(activeElement(), 'l');
      expect(nodeOf(container, 'Blueberry').control).toHaveFocus();
      expect(nodeOf(container, 'banana').control).not.toHaveFocus();
    });

    it('forgets the buffer after 500 ms', () => {
      const { container } = render(<TreeView tree={tastes} />);
      const apple = nodeOf(container, 'Apple');

      focus(apple.control);

      vi.useFakeTimers();

      try {
        keyDown(apple.control, 'b');
        keyDown(activeElement(), 'l');
        expect(nodeOf(container, 'Blueberry').control).toHaveFocus();

        act(() => {
          vi.advanceTimersByTime(500);
        });

        // "bl" is gone, so this is a fresh one-character search from here on.
        keyDown(activeElement(), 'l');
        expect(nodeOf(container, 'Lemon').control).toHaveFocus();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('collapse and focus', () => {
    it('moves the tab stop and the DOM focus to the branch when its open subtree leaves', () => {
      const Harness = () => {
        const [expanded, setExpanded] = useState(['beverages', 'juices']);

        return (
          <>
            <button data-testid='collapse' onClick={() => setExpanded([])}>
              collapse
            </button>
            <TreeView
              tree={categories}
              expanded={expanded}
              onNodeToggle={(_, ids) => setExpanded(ids)}
            />
          </>
        );
      };
      const { container, getByTestId } = render(<Harness />);
      const beverages = nodeOf(container, 'Beverages');

      focus(nodeOf(container, 'Apple juice').control);
      expect(tabStops(container)).toEqual([
        nodeOf(container, 'Apple juice').control
      ]);

      fireEvent.click(getByTestId('collapse'));

      expect(within(container).queryByText('Apple juice')).toBeNull();
      expect(beverages.item).toHaveAttribute('aria-expanded', 'false');
      expect(tabStops(container)).toEqual([beverages.control]);
      expect(beverages.control).toHaveFocus();
    });
  });

  describe('callback payloads', () => {
    it('hands onNodeToggle a fresh array with the toggled contents', () => {
      const onNodeToggle = vi.fn();
      const expanded = ['dairy'];
      const { container } = render(
        <TreeView
          tree={categories}
          expanded={expanded}
          onNodeToggle={onNodeToggle}
        />
      );

      fireEvent.click(nodeOf(container, 'Beverages').control);
      fireEvent.click(nodeOf(container, 'Dairy').control);

      const added = onNodeToggle.mock.calls[0][1];
      const removed = onNodeToggle.mock.calls[1][1];

      expect(added).toEqual(['dairy', 'beverages']);
      expect(added).not.toBe(expanded);
      expect(removed).toEqual([]);
      expect(removed).not.toBe(added);
    });
  });
});
