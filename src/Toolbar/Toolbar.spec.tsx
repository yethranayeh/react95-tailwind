// Ported from the inherited Tailwind-era suite: plain `render`, no
// ThemeProvider and no style rules.
//
// The port gives a named toolbar (or an explicit role="toolbar") a roving tab
// stop owned by the toolbar itself: Left/Right wrap, Home/End jump to the
// ends, disabled items, popup triggers, fields and nested composite widgets
// are skipped, and a nested toolbar keeps its own items. Most of this file
// tests that model, so each test says which item starts with the tab stop.

import { act, fireEvent, render, within } from '@testing-library/react';
import React, { createRef } from 'react';

import { Button } from '../Button';
import { MenuList, MenuListItem } from '../MenuList';
import { TextInput } from '../TextInput';

import { Toolbar } from './Toolbar';

/** The `tabindex` attribute of each element; null when it has none. */
const tabIndexes = (elements: HTMLElement[]) =>
  elements.map((element) => element.getAttribute('tabindex'));

/** `element.focus()` updates the toolbar's roving state through focusin. */
const focus = (element: HTMLElement) => {
  act(() => {
    element.focus();
  });
};

const buttonsIn = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>('button'));

describe('<Toolbar />', () => {
  describe('element and children', () => {
    it('renders a div', () => {
      const { container } = render(<Toolbar />);
      const toolbar = container.firstElementChild;

      expect(toolbar?.tagName).toBe('DIV');
    });

    it('renders children', () => {
      const { container } = render(<Toolbar>A nice app bar</Toolbar>);
      const toolbar = container.firstElementChild;

      expect(toolbar).toHaveTextContent('A nice app bar');
    });

    it('forwards the ref to the div', () => {
      const toolbarRef = createRef<HTMLDivElement>();
      const { container } = render(<Toolbar ref={toolbarRef} />);

      expect(toolbarRef.current).toBe(container.firstElementChild);
    });

    it('merges a custom className with its own classes', () => {
      const { container } = render(<Toolbar className='custom-toolbar' />);
      const toolbar = container.firstElementChild;

      expect(toolbar).toHaveClass('relative', 'flex', 'custom-toolbar');
      expect(toolbar?.className.endsWith('custom-toolbar')).toBe(true);
    });

    it('passes style and arbitrary HTML props through', () => {
      const { container } = render(
        <Toolbar style={{ width: 120 }} title='Formatting bar' />
      );
      const toolbar = container.firstElementChild;

      expect(toolbar).toHaveStyle({ width: '120px' });
      expect(toolbar).toHaveAttribute('title', 'Formatting bar');
    });
  });

  describe('selection', () => {
    it('disables selection on the toolbar and restores it inside fields', () => {
      const { container } = render(
        <Toolbar>
          <TextInput aria-label='Search' />
          <textarea aria-label='Notes' />
          <div contentEditable aria-label='Rich text' />
        </Toolbar>
      );
      const toolbar = container.firstElementChild as HTMLElement;
      const scope = within(toolbar);

      expect(toolbar).toHaveClass(
        'select-none',
        '[&_input]:select-text',
        '[&_textarea]:select-text',
        '[&_[contenteditable]]:select-text'
      );
      expect(scope.getByLabelText('Search')).toBeInTheDocument();
      expect(scope.getByLabelText('Notes')).toBeInTheDocument();
      expect(scope.getByLabelText('Rich text')).toBeInTheDocument();
    });

    it('lets a consumer re-enable selection with className, keeping it last', () => {
      const { container } = render(<Toolbar className='select-text' />);
      const toolbar = container.firstElementChild as HTMLElement;

      expect(toolbar).not.toHaveClass('select-none');
      expect(toolbar).toHaveClass('select-text');
      expect(toolbar.className.endsWith('select-text')).toBe(true);
    });
  });

  describe('prop: noPadding', () => {
    it('renders p-0 with noPadding and p-[4px] by default', () => {
      const { container, rerender } = render(<Toolbar />);
      const toolbar = container.firstElementChild;

      expect(toolbar).toHaveClass('p-[4px]');
      expect(toolbar).not.toHaveClass('p-0');

      rerender(<Toolbar noPadding />);

      expect(toolbar).toHaveClass('p-0');
      expect(toolbar).not.toHaveClass('p-[4px]');
    });
  });

  describe('role and naming', () => {
    it('adds no role, no aria-orientation and no tabindex when unnamed and without a role', () => {
      const { container } = render(
        <Toolbar>
          <Button>Bold</Button>
          <Button>Italic</Button>
        </Toolbar>
      );
      const toolbar = container.firstElementChild as HTMLElement;
      const buttons = buttonsIn(toolbar);

      expect(toolbar).not.toHaveAttribute('role');
      expect(toolbar).not.toHaveAttribute('aria-orientation');
      expect(buttons.every((button) => !button.hasAttribute('tabindex'))).toBe(
        true
      );
    });

    it('turns aria-label into a named horizontal toolbar with one tab stop', () => {
      const { getByRole } = render(
        <Toolbar aria-label='Formatting'>
          <Button>Bold</Button>
          <Button>Italic</Button>
          <Button>Underline</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar', { name: 'Formatting' });
      const buttons = buttonsIn(toolbar);

      expect(toolbar).toHaveAttribute('aria-orientation', 'horizontal');
      expect(tabIndexes(buttons)).toEqual(['0', '-1', '-1']);
      expect(buttons.filter((button) => button.tabIndex === 0)).toHaveLength(1);
      expect(buttons.filter((button) => button.tabIndex === -1)).toHaveLength(
        2
      );
    });

    it('names the toolbar through aria-labelledby', () => {
      const { getByRole } = render(
        <>
          <span id='formatting-label'>Formatting</span>
          <Toolbar aria-labelledby='formatting-label'>
            <Button>Bold</Button>
            <Button>Italic</Button>
          </Toolbar>
        </>
      );
      const toolbar = getByRole('toolbar', { name: 'Formatting' });

      expect(toolbar).toHaveAttribute('aria-orientation', 'horizontal');
      expect(tabIndexes(buttonsIn(toolbar))).toEqual(['0', '-1']);
    });

    it('enables the model for an explicit role=toolbar without a name', () => {
      const { getByRole, queryByRole } = render(
        <Toolbar role='toolbar'>
          <Button>Bold</Button>
          <Button>Italic</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');

      expect(toolbar).toHaveAttribute('aria-orientation', 'horizontal');
      expect(tabIndexes(buttonsIn(toolbar))).toEqual(['0', '-1']);
      expect(queryByRole('navigation')).not.toBeInTheDocument();
    });

    it('leaves an explicit role=navigation as navigation and its buttons without tabindex', () => {
      const { getByRole, queryByRole } = render(
        <Toolbar role='navigation' aria-label='Formatting'>
          <Button>Bold</Button>
          <Button>Italic</Button>
        </Toolbar>
      );
      const toolbar = getByRole('navigation', { name: 'Formatting' });
      const buttons = buttonsIn(toolbar);

      expect(toolbar).not.toHaveAttribute('aria-orientation');
      expect(queryByRole('toolbar')).not.toBeInTheDocument();
      expect(buttons.every((button) => !button.hasAttribute('tabindex'))).toBe(
        true
      );
    });
  });

  describe('keyboard: roving movement', () => {
    const renderToolbar = () =>
      render(
        <Toolbar aria-label='Formatting'>
          <Button>Bold</Button>
          <Button>Italic</Button>
          <Button>Underline</Button>
        </Toolbar>
      );

    it('moves to the next item with ArrowRight and wraps at the end', () => {
      const { getByRole } = renderToolbar();
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      focus(buttons[0]);
      fireEvent.keyDown(buttons[0], { key: 'ArrowRight' });
      expect(buttons[1]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['-1', '0', '-1']);

      fireEvent.keyDown(buttons[1], { key: 'ArrowRight' });
      expect(buttons[2]).toHaveFocus();

      fireEvent.keyDown(buttons[2], { key: 'ArrowRight' });
      expect(buttons[0]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['0', '-1', '-1']);
    });

    it('moves to the previous item with ArrowLeft and wraps at the start', () => {
      const { getByRole } = renderToolbar();
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      focus(buttons[0]);
      fireEvent.keyDown(buttons[0], { key: 'ArrowLeft' });
      expect(buttons[2]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['-1', '-1', '0']);

      fireEvent.keyDown(buttons[2], { key: 'ArrowLeft' });
      expect(buttons[1]).toHaveFocus();

      fireEvent.keyDown(buttons[1], { key: 'ArrowLeft' });
      expect(buttons[0]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['0', '-1', '-1']);
    });

    it('goes to the first item with Home and the last with End', () => {
      const { getByRole } = renderToolbar();
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      focus(buttons[1]);
      fireEvent.keyDown(buttons[1], { key: 'End' });
      expect(buttons[2]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['-1', '-1', '0']);

      fireEvent.keyDown(buttons[2], { key: 'Home' });
      expect(buttons[0]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['0', '-1', '-1']);
    });

    it('promotes the item that receives focusin to the tab stop', () => {
      const { getByRole } = renderToolbar();
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      focus(buttons[2]);

      expect(buttons[2]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['-1', '-1', '0']);
    });
  });

  describe('keyboard: which items take part', () => {
    it('skips disabled buttons', () => {
      const { getByRole } = render(
        <Toolbar aria-label='Formatting'>
          <Button>Bold</Button>
          <Button disabled>Italic</Button>
          <Button>Underline</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      expect(tabIndexes(buttons)).toEqual(['0', null, '-1']);

      focus(buttons[0]);
      fireEvent.keyDown(buttons[0], { key: 'ArrowRight' });
      expect(buttons[2]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['-1', null, '0']);

      fireEvent.keyDown(buttons[2], { key: 'ArrowRight' });
      expect(buttons[0]).toHaveFocus();
    });

    it('still includes a button nested inside a grouping div', () => {
      const { getByRole } = render(
        <Toolbar aria-label='Formatting'>
          <Button>Bold</Button>
          <div>
            <Button>Italic</Button>
          </div>
          <Button>Underline</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      expect(tabIndexes(buttons)).toEqual(['0', '-1', '-1']);

      focus(buttons[0]);
      fireEvent.keyDown(buttons[0], { key: 'ArrowRight' });
      expect(buttons[1]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['-1', '0', '-1']);
    });

    it('keeps a nested toolbar’s buttons with the inner toolbar', () => {
      const { container, getByRole } = render(
        <Toolbar aria-label='Outer'>
          <Button>Bold</Button>
          <Toolbar aria-label='Inner'>
            <Button>Left</Button>
            <Button>Right</Button>
          </Toolbar>
          <Button>Underline</Button>
        </Toolbar>
      );
      const outer = getByRole('toolbar', { name: 'Outer' });
      const inner = getByRole('toolbar', { name: 'Inner' });
      const buttons = buttonsIn(container);
      const [bold, left, right, underline] = buttons;

      expect(tabIndexes([bold, underline])).toEqual(['0', '-1']);
      expect(tabIndexes([left, right])).toEqual(['0', '-1']);
      expect(outer).toContainElement(bold);
      expect(outer).toContainElement(underline);
      expect(inner).not.toContainElement(bold);

      // The outer toolbar moves only between its own items.
      focus(bold);
      fireEvent.keyDown(bold, { key: 'ArrowRight' });
      expect(underline).toHaveFocus();
      expect(tabIndexes([bold, underline])).toEqual(['-1', '0']);

      fireEvent.keyDown(underline, { key: 'ArrowRight' });
      expect(bold).toHaveFocus();

      // The inner toolbar moves only between its own items.
      focus(left);
      fireEvent.keyDown(left, { key: 'ArrowRight' });
      expect(right).toHaveFocus();
      expect(tabIndexes([left, right])).toEqual(['-1', '0']);

      fireEvent.keyDown(right, { key: 'ArrowRight' });
      expect(left).toHaveFocus();
      expect(tabIndexes([left, right])).toEqual(['0', '-1']);
      expect(inner).toContainElement(left);
    });
  });

  describe('keyboard: fields and composite widgets keep their own keys', () => {
    it('leaves ArrowRight alone inside a TextInput, native input and textarea', () => {
      const { getByLabelText, getByRole } = render(
        <Toolbar aria-label='Formatting'>
          <Button>Bold</Button>
          <TextInput aria-label='Search' />
          <input aria-label='Native input' />
          <textarea aria-label='Native textarea' />
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const bold = buttonsIn(toolbar)[0];
      const fields = [
        getByLabelText('Search'),
        getByLabelText('Native input'),
        getByLabelText('Native textarea')
      ];

      expect(tabIndexes(buttonsIn(toolbar))).toEqual(['0']);

      fields.forEach((field) => {
        focus(field);
        expect(fireEvent.keyDown(field, { key: 'ArrowRight' })).toBe(true);
        expect(field).toHaveFocus();
        expect(bold).not.toHaveFocus();
        expect(tabIndexes([bold])).toEqual(['0']);
      });
    });

    it('leaves ArrowRight alone on a Button with aria-haspopup', () => {
      const { getByRole } = render(
        <Toolbar aria-label='Formatting'>
          <Button>Bold</Button>
          <Button aria-haspopup='listbox'>Size</Button>
          <Button>Underline</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const [bold, popup, underline] = buttonsIn(toolbar);

      expect(popup).not.toHaveAttribute('tabindex');
      expect(tabIndexes([bold, underline])).toEqual(['0', '-1']);

      focus(popup);
      expect(fireEvent.keyDown(popup, { key: 'ArrowRight' })).toBe(true);
      expect(popup).toHaveFocus();
      expect(bold).not.toHaveFocus();
      expect(underline).not.toHaveFocus();
      expect(tabIndexes([bold, underline])).toEqual(['0', '-1']);
    });

    it('leaves ArrowRight alone on a MenuListItem inside the toolbar', () => {
      const { container, getByRole } = render(
        <Toolbar aria-label='Formatting'>
          <Button>Bold</Button>
          <MenuListItem>Cut</MenuListItem>
          <Button>Underline</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const [bold, underline] = buttonsIn(toolbar);
      const item = container.querySelector('[role="menuitem"]') as HTMLElement;

      expect(tabIndexes([bold, underline])).toEqual(['0', '-1']);

      focus(item);
      expect(fireEvent.keyDown(item, { key: 'ArrowRight' })).toBe(true);
      expect(item).toHaveFocus();
      expect(bold).not.toHaveFocus();
      expect(underline).not.toHaveFocus();
      expect(tabIndexes([bold, underline])).toEqual(['0', '-1']);
    });

    it('lets a MenuList navigate its own items without moving the toolbar', () => {
      const { container, getByRole } = render(
        <Toolbar aria-label='Formatting'>
          <Button>Bold</Button>
          <MenuList>
            <MenuListItem>Cut</MenuListItem>
            <MenuListItem>Copy</MenuListItem>
          </MenuList>
          <Button>Underline</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const [bold, underline] = buttonsIn(toolbar);
      const items = Array.from(
        container.querySelectorAll<HTMLElement>('[role="menuitem"]')
      );

      focus(items[0]);
      // The menu owns ArrowRight and moves between its own items; the toolbar
      // does not take the key and its tab stops stay where they were.
      fireEvent.keyDown(items[0], { key: 'ArrowRight' });
      expect(items[1]).toHaveFocus();
      expect(underline).not.toHaveFocus();
      expect(tabIndexes([bold, underline])).toEqual(['0', '-1']);
    });
  });

  describe('keyboard: ignored and unhandled keys', () => {
    it('ignores modifier combinations', () => {
      const { getByRole } = render(
        <Toolbar aria-label='Formatting'>
          <Button>Bold</Button>
          <Button>Italic</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      focus(buttons[0]);
      [
        { ctrlKey: true },
        { altKey: true },
        { metaKey: true },
        { shiftKey: true }
      ].forEach((modifiers) => {
        expect(
          fireEvent.keyDown(buttons[0], { key: 'ArrowRight', ...modifiers })
        ).toBe(true);
        expect(buttons[0]).toHaveFocus();
        expect(tabIndexes(buttons)).toEqual(['0', '-1']);
      });
    });

    it('does not intercept Tab, Enter, Space or Escape', () => {
      const { getByRole } = render(
        <Toolbar aria-label='Formatting'>
          <Button>Bold</Button>
          <Button>Italic</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      focus(buttons[0]);
      ['Tab', 'Enter', ' ', 'Escape'].forEach((key) => {
        expect(fireEvent.keyDown(buttons[0], { key })).toBe(true);
        expect(buttons[0]).toHaveFocus();
        expect(tabIndexes(buttons)).toEqual(['0', '-1']);
      });
    });
  });

  describe('keyboard: the consumer comes first', () => {
    it('runs onKeyDown first and stops the move when it prevents the key', () => {
      const handleKeyDown = vi.fn(
        (event: React.KeyboardEvent<HTMLDivElement>) => {
          event.preventDefault();
        }
      );
      const { getByRole } = render(
        <Toolbar aria-label='Formatting' onKeyDown={handleKeyDown}>
          <Button>Bold</Button>
          <Button>Italic</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      focus(buttons[0]);
      fireEvent.keyDown(buttons[0], { key: 'ArrowRight' });

      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(handleKeyDown.mock.calls[0][0]).toMatchObject({
        key: 'ArrowRight'
      });
      expect(buttons[0]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['0', '-1']);
    });

    it('still moves when the consumer onKeyDown does not prevent the key', () => {
      const handleKeyDown = vi.fn();
      const { getByRole } = render(
        <Toolbar aria-label='Formatting' onKeyDown={handleKeyDown}>
          <Button>Bold</Button>
          <Button>Italic</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      focus(buttons[0]);
      fireEvent.keyDown(buttons[0], { key: 'ArrowRight' });

      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(buttons[1]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['-1', '0']);
    });

    it('runs onFocus first and stops the promotion when it prevents focus', () => {
      const handleFocus = vi.fn(
        (event: React.FocusEvent<HTMLDivElement>) => {
          event.preventDefault();
        }
      );
      const { getByRole } = render(
        <Toolbar aria-label='Formatting' onFocus={handleFocus}>
          <Button>Bold</Button>
          <Button>Italic</Button>
        </Toolbar>
      );
      const toolbar = getByRole('toolbar');
      const buttons = buttonsIn(toolbar);

      focus(buttons[1]);

      expect(handleFocus).toHaveBeenCalledTimes(1);
      expect(buttons[1]).toHaveFocus();
      expect(tabIndexes(buttons)).toEqual(['0', '-1']);
    });
  });
});
