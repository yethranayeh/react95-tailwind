import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Avatar } from './Avatar';

describe('<Avatar />', () => {
  it('should render a root div', () => {
    const { container } = render(<Avatar />);
    const avatarEl = container.firstElementChild;

    expect(avatarEl).toBeInTheDocument();
    expect(avatarEl?.tagName).toBe('DIV');
  });

  it('should render children as a fallback without src', () => {
    const { container } = render(<Avatar>Avatar children</Avatar>);
    const avatarEl = container.firstElementChild;

    expect(avatarEl && avatarEl.innerHTML).toBe('Avatar children');
    expect(avatarEl).toHaveClass('flex');
  });

  it('should render an img with alt when src is given', () => {
    const catGif = 'https://cdn2.thecatapi.com/images/1ac.gif';
    const { getByAltText } = render(<Avatar src={catGif} alt='cat avatar' />);
    const imageEl = getByAltText('cat avatar') as HTMLImageElement;

    expect(imageEl.tagName).toBe('IMG');
    expect(imageEl.src).toBe(catGif);
  });

  it('should default alt to the empty string', () => {
    const catGif = 'https://cdn2.thecatapi.com/images/1ac.gif';
    const { container } = render(<Avatar src={catGif} />);
    const imageEl = container.querySelector('img');

    expect(imageEl).toHaveAttribute('alt', '');
  });

  it('should render source with priority over children', () => {
    const catGif = 'https://cdn2.thecatapi.com/images/1ac.gif';
    const { queryByText } = render(
      <Avatar src={catGif} alt='cat avatar'>
        Cats are cool
      </Avatar>
    );

    expect(queryByText(/cats are cool/i)).toBeNull();
  });

  it('should handle border properly', () => {
    const { container, rerender } = render(<Avatar noBorder={false} />);
    const avatarEl = container.firstElementChild;

    expect(avatarEl).toHaveClass('bg-material');
    expect(avatarEl).toHaveClass('border-t-border-dark');

    rerender(<Avatar noBorder />);

    expect(avatarEl).not.toHaveClass('bg-material');
    expect(avatarEl).not.toHaveClass('border-t-border-dark');
  });

  it('should handle square properly', () => {
    const { container, rerender } = render(<Avatar square />);
    const avatarEl = container.firstElementChild;

    expect(avatarEl).toHaveClass('rounded-[0]');
    expect(avatarEl).not.toHaveClass('rounded-[50%]');

    rerender(<Avatar square={false} />);

    expect(avatarEl).toHaveClass('rounded-[50%]');
    expect(avatarEl).not.toHaveClass('rounded-[0]');
  });

  it('should merge a custom className', () => {
    const { container } = render(<Avatar className='my-avatar' />);
    const avatarEl = container.firstElementChild;

    expect(avatarEl).toHaveClass('my-avatar');
    expect(avatarEl).toHaveClass('box-border');
  });

  describe('prop: size', () => {
    it('should set a string size as given', () => {
      const { container } = render(<Avatar size='85%' />);
      const avatarEl = container.firstElementChild;

      expect(avatarEl).toHaveStyle({ width: '85%', height: '85%' });
    });

    it('when passed a number, sets size in px', () => {
      const { container } = render(<Avatar size={25} />);
      const avatarEl = container.firstElementChild;

      expect(avatarEl).toHaveStyle({ width: '25px', height: '25px' });
    });
  });

  describe('ref', () => {
    it('forwards the ref to the root div and clears it on unmount', () => {
      const avatarRef = createRef<HTMLDivElement>();
      const { container, unmount } = render(<Avatar ref={avatarRef} />);

      expect(avatarRef.current).toBe(container.firstElementChild);

      unmount();

      expect(avatarRef.current).toBeNull();
    });
  });
});
