import { fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { renderWithTheme } from '../../test/utils';
import { blockSizes } from '../common/utils';

import { Button } from './Button';

const defaultProps = {
  children: 'click me'
};

describe('<Button />', () => {
  it('should render button', () => {
    const { getByRole } = render(<Button {...defaultProps} />);
    const button = getByRole('button');

    expect(button).toBeInTheDocument();
    expect(button.tagName).toBe('BUTTON');
  });

  it('should default type to "button"', () => {
    const { getByRole } = render(<Button {...defaultProps} />);
    const button = getByRole('button');

    expect(button).toHaveAttribute('type', 'button');
  });

  it('should handle different types', () => {
    const { getByRole } = render(<Button {...defaultProps} type='submit' />);
    const button = getByRole('button');

    expect(button).toHaveAttribute('type', 'submit');
  });

  it('should not submit a form unless type is submit', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const user = userEvent.setup();
    const { getByRole } = render(
      <form onSubmit={onSubmit}>
        <Button {...defaultProps} />
      </form>
    );

    await user.click(getByRole('button'));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should submit the surrounding form when type is submit', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const user = userEvent.setup();
    const { getByRole } = render(
      <form onSubmit={onSubmit}>
        <Button {...defaultProps} type='submit' />
      </form>
    );

    await user.click(getByRole('button'));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('should render a custom element with the button classes and its own props', () => {
    const { container } = render(
      <Button {...defaultProps} as='a' title='next'>
        next
      </Button>
    );
    const anchor = container.firstElementChild as HTMLAnchorElement;

    expect(anchor.tagName).toBe('A');
    expect(anchor).toHaveClass('relative');
    expect(anchor).toHaveClass('px-[10px]');
    expect(anchor.getAttribute('title')).toBe('next');
    // the reference renders type on the element even when `as` swaps it
    expect(anchor.getAttribute('type')).toBe('button');
  });

  it('should call onTouchStart and render without one', () => {
    const onTouchStart = vi.fn();
    const { getByRole, rerender } = render(<Button {...defaultProps} />);

    // the default is the shared noOp: a touchstart must not throw
    fireEvent.touchStart(getByRole('button'));

    rerender(<Button {...defaultProps} onTouchStart={onTouchStart} />);
    fireEvent.touchStart(getByRole('button'));

    expect(onTouchStart).toHaveBeenCalledTimes(1);
  });

  it('should handle click properly', async () => {
    const onButtonClick = vi.fn();
    const user = userEvent.setup();
    const { getByRole } = render(
      <Button {...defaultProps} type='button' onClick={onButtonClick} />
    );
    const button = getByRole('button');

    await user.click(button);

    expect(onButtonClick).toHaveBeenCalled();
  });

  it('should handle disabled for all variants', () => {
    // jsdom resolves no CSS variables, so the concrete colours and shadows are
    // verified in R95-10's browser cases.
    const { getByRole, rerender } = renderWithTheme(
      <Button {...defaultProps} disabled />
    );

    expect(getByRole('button')).toBeDisabled();
    expect(getByRole('button')).toHaveClass('text-disabled');

    for (const variant of ['default', 'raised', 'thin', 'menu'] as const) {
      rerender(<Button {...defaultProps} variant={variant} disabled />);

      expect(getByRole('button')).toBeDisabled();
      expect(getByRole('button')).toHaveClass('text-disabled');
      expect(getByRole('button')).toHaveClass('bg-material');
    }

    rerender(<Button {...defaultProps} variant='flat' disabled />);

    expect(getByRole('button')).toBeDisabled();
    expect(getByRole('button')).toHaveClass('text-disabled');
    expect(getByRole('button')).toHaveClass('bg-flat-light');
    expect(getByRole('button')).not.toHaveClass('bg-canvas');
    expect(getByRole('button')).not.toHaveClass('bg-flat-disabled');
  });

  it('should use the window bevel for the raised variant', () => {
    const { getByRole, rerender } = render(
      <Button {...defaultProps} variant='raised' />
    );

    expect(getByRole('button')).toHaveClass('button-bevel-window');
    expect(getByRole('button')).not.toHaveClass('button-bevel-raised');

    rerender(<Button {...defaultProps} variant='raised' active />);

    expect(getByRole('button')).toHaveClass('button-bevel-window-invert');
    expect(getByRole('button')).toHaveClass('bg-hatched');
  });

  it('should mark the active and disabled states that suppress the focus ring', () => {
    // The reference paints no dotted ring on a pressed or disabled button, so
    // each state carries a marker class the stylesheet keys off.
    const { getByRole, rerender } = render(<Button {...defaultProps} />);
    const button = getByRole('button');

    expect(button).not.toHaveClass('button-active');
    expect(button).not.toHaveClass('button-disabled');

    rerender(<Button {...defaultProps} active />);

    expect(button).toHaveClass('button-active');
    expect(button).not.toHaveClass('button-disabled');

    rerender(<Button {...defaultProps} disabled />);

    expect(button).toHaveClass('button-disabled');
    expect(button).not.toHaveClass('button-active');
  });

  it('should paint the bevel on ::before and the focus ring on ::after', () => {
    // The reference draws both on pseudo-elements, so neither costs layout: the
    // element carries no border of its own and no focus outline.
    const { getByRole, rerender } = render(<Button {...defaultProps} />);
    const button = getByRole('button');

    expect(button).toHaveClass('button-layer');
    expect(button).toHaveClass('button-bevel');
    expect(button).toHaveClass('button-bevel-raised');
    expect(button).not.toHaveClass('border-w95');
    expect(button).not.toHaveClass('focus-outline');

    rerender(<Button {...defaultProps} active />);

    expect(button).toHaveClass('button-bevel-sunken');
    // tailwind-merge keeps the later bevel only
    expect(button).not.toHaveClass('button-bevel-raised');

    rerender(<Button {...defaultProps} primary />);

    expect(button).toHaveClass('button-primary');
    expect(button).not.toHaveClass('border-solid');
  });

  it('should border thin and menu in transparent, hatching nothing when active', () => {
    for (const variant of ['thin', 'menu'] as const) {
      const { getByRole, rerender, unmount } = render(
        <Button {...defaultProps} variant={variant} />
      );

      expect(getByRole('button')).toHaveClass('border-transparent');
      expect(getByRole('button')).not.toHaveClass('border-thin-raised');
      expect(getByRole('button')).not.toHaveClass('bg-hatched');

      rerender(<Button {...defaultProps} variant={variant} active />);

      expect(getByRole('button')).toHaveClass('border-thin-sunken');
      expect(getByRole('button')).not.toHaveClass('bg-hatched');

      unmount();
    }
  });

  it('should render flat on the canvas with the flat-dark border', () => {
    const { getByRole } = render(<Button {...defaultProps} variant='flat' />);
    const button = getByRole('button');

    expect(button).toHaveClass('button-layer');
    expect(button).toHaveClass('button-layer-flat');
    expect(button).toHaveClass('bg-canvas');
    expect(button).toHaveClass('border-flat-dark');
    expect(button).toHaveClass('outline-2');
    expect(button).toHaveClass('outline-transparent');
    expect(button).toHaveClass('outline-offset-[-4px]');
    expect(button).not.toHaveClass('bg-flat');
    expect(button).not.toHaveClass('border-0');
  });

  it('should leave the flat box unchanged when active', () => {
    const { getByRole } = render(
      <Button {...defaultProps} variant='flat' active />
    );
    const button = getByRole('button');

    expect(button).toHaveClass('bg-canvas');
    expect(button).toHaveClass('border-flat-dark');
    expect(button).toHaveClass('pt-[2px]');
    expect(button).not.toHaveClass('border-sunken');
    expect(button).not.toHaveClass('bg-flat-disabled');
  });

  it('should push the label down when active, except when disabled', () => {
    const { getByRole, rerender } = render(<Button {...defaultProps} active />);

    expect(getByRole('button')).toHaveClass('pt-[2px]');

    rerender(<Button {...defaultProps} active disabled />);

    expect(getByRole('button')).toHaveClass('pt-0');
    expect(getByRole('button')).not.toHaveClass('pt-[2px]');
  });

  it('should handle fullWidth prop', () => {
    const { getByRole, rerender } = render(
      <Button {...defaultProps} fullWidth />
    );
    const button = getByRole('button');

    expect(button).toHaveClass('w-full');

    rerender(<Button {...defaultProps} fullWidth={false} />);

    expect(button).not.toHaveClass('w-full');
  });

  it('should handle button sizes properly', () => {
    const { getByRole, rerender } = renderWithTheme(
      <Button {...defaultProps} size='sm' />
    );

    expect(getByRole('button')).toHaveClass(`h-[${blockSizes.sm}]`);

    rerender(<Button {...defaultProps} size='lg' />);

    expect(getByRole('button')).toHaveClass(`h-[${blockSizes.lg}]`);
  });

  it('should handle square prop', () => {
    const { getByRole, rerender } = renderWithTheme(
      <Button {...defaultProps} square size='md' />
    );
    const button = getByRole('button');

    expect(button).toHaveClass(`w-[${blockSizes.md}]`);
    expect(button).toHaveClass('px-0');
    expect(button).not.toHaveClass('px-[10px]');

    rerender(<Button {...defaultProps} />);

    const plain = getByRole('button');
    expect(plain).not.toHaveClass('px-0');
    expect(plain).toHaveClass('px-[10px]');
  });

  it('should render children', () => {
    const { getByRole } = render(<Button {...defaultProps} />);
    const button = getByRole('button');

    expect(button.innerHTML).toBe('click me');
  });

  describe('prop: disabled', () => {
    it('should render disabled', () => {
      const { getByRole } = renderWithTheme(<Button {...defaultProps} disabled />);
      const button = getByRole('button');

      expect(button).toBeDisabled();
    });
    it('should not fire click when disabled', () => {
      const onButtonClick = vi.fn();
      const { getByRole } = render(
        <Button
          {...defaultProps}
          type='button'
          disabled
          onClick={onButtonClick}
        />
      );
      const button = getByRole('button');

      fireEvent.click(button);

      expect(onButtonClick).not.toHaveBeenCalled();
    });

    it('should drop the click handler when disabled, not rely on the element', () => {
      // A native <button disabled> swallows the click by itself; `as` swaps in an
      // element that does not, so this asserts the component passes no onClick.
      const onButtonClick = vi.fn();
      const { container } = render(
        <Button {...defaultProps} as='a' disabled onClick={onButtonClick} />
      );

      fireEvent.click(container.firstElementChild as HTMLAnchorElement);

      expect(onButtonClick).not.toHaveBeenCalled();
    });
  });
});
