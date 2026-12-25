// Ported from the inherited suite in the Tailwind era: plain `render`, no
// ThemeProvider and no style rules. The reference's commented-out tabIndex
// attempt is real here (the roving stop of the surrounding MenuList), so the
// tabIndex cases are contract, not style.

import { fireEvent, render } from '@testing-library/react';
import React, { createRef } from 'react';

import { MenuListItem } from './MenuListItem';

describe('<MenuListItem />', () => {
  describe('element and children', () => {
    it('renders an li with role menuitem', () => {
      const { container, getByRole } = render(<MenuListItem />);

      expect(container.querySelector('li')).toBe(getByRole('menuitem'));
    });

    it('renders children', () => {
      const textContent = 'Hi there!';
      const { getByText } = render(
        <MenuListItem>
          <span>{textContent}</span>
        </MenuListItem>
      );

      expect(getByText(textContent)).toBeInTheDocument();
    });

    it('lets a consumer role win', () => {
      const { getByRole, queryByRole } = render(
        <MenuListItem role='option' />
      );

      expect(getByRole('option')).toHaveAttribute('role', 'option');
      expect(queryByRole('menuitem')).not.toBeInTheDocument();
    });

    it('has the displayName MenuListItem', () => {
      expect(MenuListItem.displayName).toBe('MenuListItem');
    });
  });

  describe('prop: disabled', () => {
    it('marks itself aria-disabled when disabled, and not before', () => {
      const { getByRole, rerender } = render(<MenuListItem />);

      expect(getByRole('menuitem')).not.toHaveAttribute('aria-disabled');

      rerender(<MenuListItem disabled />);

      expect(getByRole('menuitem')).toHaveAttribute('aria-disabled', 'true');
    });

    it('paints the disabled text and ignores the pointer', () => {
      const { getByRole } = render(<MenuListItem disabled />);
      const item = getByRole('menuitem');

      expect(item).toHaveClass('text-disabled', 'pointer-events-none');
      expect(item).not.toHaveClass('text-material-text');
    });

    it('is not focusable, so it has no tabindex', () => {
      const { getByRole, rerender } = render(<MenuListItem disabled />);

      expect(getByRole('menuitem')).not.toHaveAttribute('tabindex');

      rerender(<MenuListItem />);

      expect(getByRole('menuitem')).toHaveAttribute('tabindex', '-1');
    });

    it('never calls onClick', () => {
      const clickHandler = vi.fn();
      const { getByRole } = render(
        <MenuListItem disabled onClick={clickHandler} />
      );

      fireEvent.click(getByRole('menuitem'));

      expect(clickHandler).not.toHaveBeenCalled();
    });
  });

  describe('prop: onClick', () => {
    it('is called once when clicked', () => {
      const clickHandler = vi.fn();
      const { getByRole } = render(<MenuListItem onClick={clickHandler} />);

      fireEvent.click(getByRole('menuitem'));

      expect(clickHandler).toHaveBeenCalledTimes(1);
    });
  });

  describe('prop: square', () => {
    it('is as wide as it is tall, and spreads its content', () => {
      const { getByRole } = render(<MenuListItem square />);
      const item = getByRole('menuitem');

      expect(item).toHaveClass('w-[44px]', 'justify-around');
      expect(item).not.toHaveClass('justify-between');
    });

    it('spreads its content between the edges when not square', () => {
      const { getByRole } = render(<MenuListItem />);

      expect(getByRole('menuitem')).toHaveClass('justify-between');
    });
  });

  describe('prop: size', () => {
    it('sets the height and the matching line-height for each size', () => {
      const { getByRole, rerender } = render(<MenuListItem size='sm' />);

      expect(getByRole('menuitem')).toHaveClass('h-[28px]', 'leading-[28px]');

      rerender(<MenuListItem size='md' />);

      expect(getByRole('menuitem')).toHaveClass('h-[36px]', 'leading-[36px]');

      rerender(<MenuListItem size='lg' />);

      expect(getByRole('menuitem')).toHaveClass('h-[44px]', 'leading-[44px]');
    });

    it('defaults to lg', () => {
      const { getByRole } = render(<MenuListItem />);

      expect(getByRole('menuitem')).toHaveClass('h-[44px]', 'leading-[44px]');
    });
  });

  describe('prop: primary', () => {
    it('is bold when primary and normal otherwise', () => {
      const { getByRole, rerender } = render(<MenuListItem primary />);

      expect(getByRole('menuitem')).toHaveClass('font-bold');
      expect(getByRole('menuitem')).not.toHaveClass('font-normal');

      rerender(<MenuListItem />);

      expect(getByRole('menuitem')).toHaveClass('font-normal');
      expect(getByRole('menuitem')).not.toHaveClass('font-bold');
    });
  });

  describe('hover', () => {
    // Only the class composition is asserted: jsdom has no hover, so the paint a
    // browser produces from these utilities is not asserted anywhere here.
    it('composes the hover classes when enabled and none when disabled, asserting classes and not the paint', () => {
      const { getByRole, rerender } = render(<MenuListItem />);

      expect(getByRole('menuitem')).toHaveClass(
        'hover:text-material-text-invert',
        'hover:bg-hover-background',
        'hover:cursor-default'
      );

      rerender(<MenuListItem disabled />);

      const item = getByRole('menuitem');

      expect(item).toHaveClass('text-disabled', 'pointer-events-none');
      expect(item).not.toHaveClass('hover:text-material-text-invert');
      expect(item).not.toHaveClass('hover:bg-hover-background');
      expect(item).not.toHaveClass('hover:cursor-default');
    });
  });

  describe('prop: className and style', () => {
    it('merges the className on the li, after its own classes', () => {
      const { getByRole } = render(<MenuListItem className='custom-item' />);
      const item = getByRole('menuitem');

      expect(item).toHaveClass('box-border');
      expect(item.className.endsWith('custom-item')).toBe(true);
    });

    it('applies the style on the li', () => {
      const { getByRole } = render(<MenuListItem style={{ marginTop: 12 }} />);

      expect(getByRole('menuitem')).toHaveStyle({ marginTop: '12px' });
    });
  });

  describe('ref', () => {
    it('reaches the li', () => {
      const itemRef = createRef<HTMLLIElement>();
      const { container } = render(<MenuListItem ref={itemRef} />);

      expect(itemRef.current).toBe(container.querySelector('li'));
    });
  });

  describe('tabIndex', () => {
    it('is -1 for an enabled item outside a MenuList', () => {
      const { getByRole } = render(<MenuListItem />);

      expect(getByRole('menuitem')).toHaveAttribute('tabindex', '-1');
    });
  });

  describe('selection', () => {
    it('disables text selection on both enabled and disabled items', () => {
      const { getByRole, rerender } = render(<MenuListItem />);

      expect(getByRole('menuitem')).toHaveClass('select-none');

      rerender(<MenuListItem disabled />);

      expect(getByRole('menuitem')).toHaveClass('select-none');
    });

    it('lets a consumer re-enable selection with className', () => {
      const { getByRole } = render(<MenuListItem className='select-text' />);
      const item = getByRole('menuitem');

      expect(item).not.toHaveClass('select-none');
      expect(item).toHaveClass('select-text');
    });
  });
});
