// Ported from the inherited suite in the Tailwind era: plain `render`, no
// ThemeProvider and no style rules.
//
// The reference has no keyboard model (`// TODO keyboard controls`); the port's
// is a roving tabindex owned by the list, arrows/Home/End over the enabled
// items, typeahead, Enter and space activating through the item's own click,
// and Escape deliberately left to the consumer. That model is what most of this
// file tests, so it says plainly which state each keystroke starts from.

import { act, fireEvent, render } from '@testing-library/react';
import React, { createRef, useState } from 'react';

import { MenuList, MenuListItem } from './MenuList';

/** The `tabindex` attribute of each item; null when the item has none. */
const tabIndexes = (items: HTMLElement[]) =>
  items.map((item) => item.getAttribute('tabindex'));

/** `element.focus()` may update the list's roving state, so it runs in `act`. */
const focus = (element: HTMLElement) => {
  act(() => {
    element.focus();
  });
};

const renderMenu = (labels: string[]) =>
  render(
    <MenuList>
      {labels.map((label) => (
        <MenuListItem key={label}>{label}</MenuListItem>
      ))}
    </MenuList>
  );

describe('<MenuList />', () => {
  describe('element and children', () => {
    it('renders a ul with role menu', () => {
      const { container, getByRole } = render(<MenuList />);

      expect(container.querySelector('ul')).toBe(getByRole('menu'));
    });

    it('lets a consumer role win', () => {
      const { getByRole, queryByRole } = render(<MenuList role='listbox' />);

      expect(getByRole('listbox')).toHaveAttribute('role', 'listbox');
      expect(queryByRole('menu')).not.toBeInTheDocument();
    });

    it('renders children', () => {
      const textContent = 'Hi there!';
      const { getByText } = render(
        <MenuList>
          <span>{textContent}</span>
        </MenuList>
      );

      expect(getByText(textContent)).toBeInTheDocument();
    });

    it('has the displayName MenuList', () => {
      expect(MenuList.displayName).toBe('MenuList');
    });
  });

  describe('prop: inline', () => {
    it('lays the list out inline, centred', () => {
      const { getByRole } = render(<MenuList inline />);

      expect(getByRole('menu')).toHaveClass('inline-flex', 'items-center');
    });
  });

  describe('prop: fullWidth', () => {
    it('takes the full width, and gives up w-auto to do it', () => {
      const { getByRole } = render(<MenuList fullWidth />);
      const menu = getByRole('menu');

      expect(menu).toHaveClass('w-full');
      expect(menu).not.toHaveClass('w-auto');
    });

    it('keeps w-auto otherwise', () => {
      const { getByRole } = render(<MenuList />);
      const menu = getByRole('menu');

      expect(menu).toHaveClass('w-auto');
      expect(menu).not.toHaveClass('w-full');
    });
  });

  describe('prop: shadow', () => {
    it('is accepted and paints nothing extra', () => {
      const { getByRole, rerender } = render(<MenuList />);
      const plain = getByRole('menu').className;

      rerender(<MenuList shadow />);

      const menu = getByRole('menu');

      expect(menu.className).toBe(plain);
      expect(menu).not.toHaveAttribute('shadow');
    });
  });

  describe('ref', () => {
    it('reaches the ul', () => {
      const listRef = createRef<HTMLUListElement>();
      const { container } = render(<MenuList ref={listRef} />);

      expect(listRef.current).toBe(container.querySelector('ul'));
    });
  });

  describe('prop: className and style', () => {
    it('merges the className on the ul, after its own classes', () => {
      const { getByRole } = render(<MenuList className='custom-menu' />);
      const menu = getByRole('menu');

      expect(menu).toHaveClass('box-border');
      expect(menu.className.endsWith('custom-menu')).toBe(true);
    });

    it('applies the style on the ul', () => {
      const { getByRole } = render(<MenuList style={{ marginTop: 12 }} />);

      expect(getByRole('menu')).toHaveStyle({ marginTop: '12px' });
    });
  });

  describe('roving tabindex', () => {
    it('gives the first enabled item tabIndex 0 and the rest -1 on mount', () => {
      const { getAllByRole } = renderMenu(['Apple', 'Banana', 'Cherry']);

      expect(tabIndexes(getAllByRole('menuitem'))).toEqual(['0', '-1', '-1']);
    });

    it('starts at the first enabled item when the first item is disabled', () => {
      const { getAllByRole } = render(
        <MenuList>
          <MenuListItem disabled>Apple</MenuListItem>
          <MenuListItem>Banana</MenuListItem>
        </MenuList>
      );

      expect(tabIndexes(getAllByRole('menuitem'))).toEqual([null, '0']);
    });

    it('moves the stop to the item that receives focus', () => {
      const { getAllByRole } = renderMenu(['Apple', 'Banana', 'Cherry']);
      const items = getAllByRole('menuitem');

      focus(items[1]);

      expect(items[1]).toHaveFocus();
      expect(tabIndexes(items)).toEqual(['-1', '0', '-1']);
    });
  });

  describe('keyboard: arrows', () => {
    it('moves to the next enabled item with ArrowDown and ArrowRight, wrapping at the end', () => {
      const { getAllByRole } = render(
        <MenuList>
          <MenuListItem>Apple</MenuListItem>
          <MenuListItem disabled>Banana</MenuListItem>
          <MenuListItem>Cherry</MenuListItem>
        </MenuList>
      );
      const items = getAllByRole('menuitem');

      focus(items[0]);
      fireEvent.keyDown(items[0], { key: 'ArrowDown' });
      expect(items[2]).toHaveFocus();
      expect(tabIndexes(items)).toEqual(['-1', null, '0']);

      // From the last enabled item the arrow wraps to the first, still skipping
      // the disabled one on the way.
      fireEvent.keyDown(items[2], { key: 'ArrowRight' });
      expect(items[0]).toHaveFocus();
      expect(tabIndexes(items)).toEqual(['0', null, '-1']);
    });

    it('moves to the previous enabled item with ArrowUp and ArrowLeft, wrapping at the start', () => {
      const { getAllByRole } = render(
        <MenuList>
          <MenuListItem>Apple</MenuListItem>
          <MenuListItem disabled>Banana</MenuListItem>
          <MenuListItem>Cherry</MenuListItem>
        </MenuList>
      );
      const items = getAllByRole('menuitem');

      focus(items[2]);
      fireEvent.keyDown(items[2], { key: 'ArrowUp' });
      expect(items[0]).toHaveFocus();
      expect(tabIndexes(items)).toEqual(['0', null, '-1']);

      fireEvent.keyDown(items[0], { key: 'ArrowLeft' });
      expect(items[2]).toHaveFocus();
      expect(tabIndexes(items)).toEqual(['-1', null, '0']);
    });

    it('goes to the first enabled item with Home and the last with End', () => {
      const { getAllByRole } = render(
        <MenuList>
          <MenuListItem disabled>Apple</MenuListItem>
          <MenuListItem>Banana</MenuListItem>
          <MenuListItem>Cherry</MenuListItem>
          <MenuListItem disabled>Damson</MenuListItem>
        </MenuList>
      );
      const items = getAllByRole('menuitem');

      focus(items[1]);
      fireEvent.keyDown(items[1], { key: 'End' });
      expect(items[2]).toHaveFocus();
      expect(tabIndexes(items)).toEqual([null, '-1', '0', null]);

      fireEvent.keyDown(items[2], { key: 'Home' });
      expect(items[1]).toHaveFocus();
      expect(tabIndexes(items)).toEqual([null, '0', '-1', null]);
    });
  });

  describe('keyboard: typeahead', () => {
    const renderTypeahead = () =>
      renderMenu(['Apple', 'Banana', 'Blueberry', 'Cherry']);

    it('focuses the next item that starts with the typed character', () => {
      const { getAllByRole } = renderTypeahead();
      const items = getAllByRole('menuitem');

      focus(items[0]);
      fireEvent.keyDown(items[0], { key: 'b' });

      expect(items[1]).toHaveFocus();
      expect(tabIndexes(items)).toEqual(['-1', '0', '-1', '-1']);
    });

    it('cycles through the repeated character before the buffer expires', () => {
      const { getAllByRole } = renderTypeahead();
      const items = getAllByRole('menuitem');

      focus(items[0]);
      fireEvent.keyDown(items[0], { key: 'b' });
      expect(items[1]).toHaveFocus();

      fireEvent.keyDown(items[1], { key: 'b' });
      expect(items[2]).toHaveFocus();
      expect(tabIndexes(items)).toEqual(['-1', '-1', '0', '-1']);
    });

    it('reaches an item further down the list from a single character', () => {
      const { getAllByRole } = renderTypeahead();
      const items = getAllByRole('menuitem');

      focus(items[0]);
      fireEvent.keyDown(items[0], { key: 'c' });

      expect(items[3]).toHaveFocus();
      expect(tabIndexes(items)).toEqual(['-1', '-1', '-1', '0']);
    });

    it('starts a new search when a different character follows a cycle', () => {
      const { getAllByRole } = renderTypeahead();
      const items = getAllByRole('menuitem');

      focus(items[0]);
      fireEvent.keyDown(items[0], { key: 'b' });
      expect(items[1]).toHaveFocus();

      fireEvent.keyDown(items[1], { key: 'b' });
      expect(items[2]).toHaveFocus();

      fireEvent.keyDown(items[2], { key: 'c' });
      expect(items[3]).toHaveFocus();
      expect(tabIndexes(items)).toEqual(['-1', '-1', '-1', '0']);
    });

    it('matches a multi-character prefix, not just the last character', () => {
      // "a" alone would wrap to Apple; "ba" only matches Banana.
      const { getAllByRole } = renderTypeahead();
      const items = getAllByRole('menuitem');

      focus(items[0]);
      fireEvent.keyDown(items[0], { key: 'b' });
      fireEvent.keyDown(items[1], { key: 'a' });

      expect(items[1]).toHaveFocus();
      expect(items[0]).not.toHaveFocus();
    });

    it('is case-insensitive', () => {
      const { getAllByRole } = renderTypeahead();
      const items = getAllByRole('menuitem');

      focus(items[0]);
      fireEvent.keyDown(items[0], { key: 'B' });

      expect(items[1]).toHaveFocus();
    });
  });

  describe('keyboard: activation', () => {
    const renderTwo = (first: () => void, second: () => void) =>
      render(
        <MenuList>
          <MenuListItem onClick={first}>Apple</MenuListItem>
          <MenuListItem onClick={second}>Banana</MenuListItem>
        </MenuList>
      );

    it('activates the focused item on Enter, exactly once, and prevents the default', () => {
      const first = vi.fn();
      const second = vi.fn();
      const { getAllByRole } = renderTwo(first, second);
      const items = getAllByRole('menuitem');

      focus(items[0]);

      expect(fireEvent.keyDown(items[0], { key: 'Enter' })).toBe(false);
      expect(first).toHaveBeenCalledTimes(1);
      expect(second).not.toHaveBeenCalled();
    });

    it('activates the focused item on space, exactly once, and prevents the default', () => {
      const first = vi.fn();
      const second = vi.fn();
      const { getAllByRole } = renderTwo(first, second);
      const items = getAllByRole('menuitem');

      focus(items[1]);

      expect(fireEvent.keyDown(items[1], { key: ' ' })).toBe(false);
      expect(second).toHaveBeenCalledTimes(1);
      expect(first).not.toHaveBeenCalled();
    });

    it('never activates a disabled item, even when the consumer makes it focusable', () => {
      const clickHandler = vi.fn();
      const { getAllByRole } = render(
        <MenuList>
          <MenuListItem disabled tabIndex={0} onClick={clickHandler}>
            Apple
          </MenuListItem>
          <MenuListItem>Banana</MenuListItem>
        </MenuList>
      );
      const items = getAllByRole('menuitem');

      focus(items[0]);
      expect(items[0]).toHaveFocus();

      fireEvent.keyDown(items[0], { key: 'Enter' });
      fireEvent.keyDown(items[0], { key: ' ' });
      fireEvent.click(items[0]);

      expect(clickHandler).not.toHaveBeenCalled();
    });
  });

  describe('keyboard: Escape', () => {
    it('is not handled, not prevented, and still bubbles', () => {
      const onKeyDown = vi.fn();
      const onBubble = vi.fn();
      const { getAllByRole } = render(
        <div onKeyDown={onBubble}>
          <MenuList onKeyDown={onKeyDown}>
            <MenuListItem>Apple</MenuListItem>
            <MenuListItem>Banana</MenuListItem>
          </MenuList>
        </div>
      );
      const items = getAllByRole('menuitem');

      focus(items[0]);

      expect(fireEvent.keyDown(items[0], { key: 'Escape' })).toBe(true);
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onBubble).toHaveBeenCalledTimes(1);
      expect(items[0]).toHaveFocus();
    });

    it('lets a consumer close the list and does not revert that', () => {
      const Consumer = () => {
        const [open, setOpen] = useState(true);

        return (
          <div>
            {open && (
              <MenuList
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setOpen(false);
                }}
              >
                <MenuListItem>Apple</MenuListItem>
              </MenuList>
            )}
            <output data-testid='state'>{open ? 'open' : 'closed'}</output>
          </div>
        );
      };
      const { getAllByRole, getByTestId, queryByRole } = render(<Consumer />);

      fireEvent.keyDown(getAllByRole('menuitem')[0], { key: 'Escape' });

      expect(getByTestId('state')).toHaveTextContent('closed');
      expect(queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  describe('keyboard: the consumer comes first', () => {
    it('still receives ArrowDown, and the list moves focus afterwards', () => {
      const onKeyDown = vi.fn();
      const { getAllByRole } = render(
        <MenuList onKeyDown={onKeyDown}>
          <MenuListItem>Apple</MenuListItem>
          <MenuListItem>Banana</MenuListItem>
        </MenuList>
      );
      const items = getAllByRole('menuitem');

      focus(items[0]);
      fireEvent.keyDown(items[0], { key: 'ArrowDown' });

      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onKeyDown.mock.calls[0][0].key).toBe('ArrowDown');
      expect(items[1]).toHaveFocus();
    });

    it('does not move focus when the consumer prevents ArrowDown', () => {
      const { getAllByRole } = render(
        <MenuList onKeyDown={(event) => event.preventDefault()}>
          <MenuListItem>Apple</MenuListItem>
          <MenuListItem>Banana</MenuListItem>
        </MenuList>
      );
      const items = getAllByRole('menuitem');

      focus(items[0]);
      fireEvent.keyDown(items[0], { key: 'ArrowDown' });

      expect(items[0]).toHaveFocus();
      expect(items[1]).not.toHaveFocus();
      expect(tabIndexes(items)).toEqual(['0', '-1']);
    });
  });

  describe('keyboard: descendants of an item', () => {
    it('leaves keys pressed on an <a> inside an item alone', () => {
      const { container, getAllByRole } = render(
        <MenuList>
          <MenuListItem>
            <a href='#apple'>Apple</a>
          </MenuListItem>
          <MenuListItem>Banana</MenuListItem>
        </MenuList>
      );
      const items = getAllByRole('menuitem');
      const link = container.querySelector('a') as HTMLAnchorElement;

      focus(link);

      expect(fireEvent.keyDown(link, { key: 'ArrowDown' })).toBe(true);
      expect(link).toHaveFocus();
      expect(tabIndexes(items)).toEqual(['0', '-1']);
    });
  });
});

