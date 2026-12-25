import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Counter } from './Counter';

describe('<Counter />', () => {
  it('renders an img with a default aria-label equal to the value', () => {
    const { getByRole } = render(<Counter />);
    const counter = getByRole('img');

    expect(counter).toBeInTheDocument();
    expect(counter).toHaveAttribute('aria-label', '0');
  });

  it('uses the value as default aria-label', () => {
    const { getByRole } = render(<Counter value={42} />);

    expect(getByRole('img')).toHaveAttribute('aria-label', '42');
  });

  it('lets a caller aria-label win', () => {
    const { getByRole } = render(<Counter value={42} aria-label='score' />);

    expect(getByRole('img')).toHaveAttribute('aria-label', 'score');
  });

  it('suppresses the default label when aria-labelledby is given', () => {
    const { getByRole } = render(
      <>
        <span id='counter-label'>score</span>
        <Counter value={42} aria-labelledby='counter-label' />
      </>
    );

    expect(getByRole('img')).not.toHaveAttribute('aria-label');
    expect(getByRole('img')).toHaveAttribute('aria-labelledby', 'counter-label');
  });

  it('makes its text unselectable by default', () => {
    const { getByRole } = render(<Counter />);

    expect(getByRole('img')).toHaveClass('select-none');
  });

  it('lets select-text replace select-none through className', () => {
    const { getByRole } = render(<Counter className='select-text' />);
    const counter = getByRole('img');

    expect(counter).not.toHaveClass('select-none');
    expect(counter).toHaveClass('select-text');
  });

  it('should handle custom style', () => {
    const { getByRole } = render(
      <Counter style={{ backgroundColor: 'papayawhip' }} />
    );

    expect(getByRole('img').style.backgroundColor).toBe('papayawhip');
  });

  it('should handle custom props', () => {
    const customProps: React.HTMLAttributes<HTMLDivElement> = {
      title: 'potatoe'
    };
    const { getByRole } = render(<Counter {...customProps} />);

    expect(getByRole('img')).toHaveAttribute('title', 'potatoe');
  });

  it('forwards ref and applies className/style/custom props on the wrapper', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByRole } = render(
      <Counter
        ref={ref}
        className='custom-class'
        style={{ backgroundColor: 'papayawhip' }}
        title='potatoe'
      />
    );
    const counter = getByRole('img');

    expect(ref.current).toBe(counter);
    expect(counter).toHaveClass('custom-class');
    expect(counter.style.backgroundColor).toBe('papayawhip');
    expect(counter).toHaveAttribute('title', 'potatoe');
    expect(counter).not.toHaveAttribute('value');
    expect(counter).not.toHaveAttribute('minLength');
    expect(counter).not.toHaveAttribute('size');
  });

  describe('prop: minLength', () => {
    it('renders correct number of digits (default 3)', () => {
      const { getByRole } = render(<Counter value={32} />);
      const counter = getByRole('img');

      expect(counter.childElementCount).toBe(3);
    });

    it('renders correct number of digits', () => {
      const { getByRole } = render(<Counter value={32} minLength={7} />);
      const counter = getByRole('img');

      expect(counter.childElementCount).toBe(7);
    });

    it('value length takes priority if bigger than minLength', () => {
      const { getByRole } = render(<Counter value={1234} minLength={2} />);
      const counter = getByRole('img');

      expect(counter.childElementCount).toBe(4);
    });
  });

  describe('digit rendering', () => {
    it('hides every digit wrapper with seven segments', () => {
      const { getByRole } = render(<Counter value={32} />);
      const counter = getByRole('img');

      for (const digit of Array.from(counter.children)) {
        expect(digit).toHaveAttribute('aria-hidden', 'true');
        expect(digit.querySelectorAll('span')).toHaveLength(7);
      }
    });

    it('renders the reference active segments for a known digit', () => {
      const eight = render(<Counter value={8} minLength={1} />);
      const eightDigit = eight.getByRole('img').firstElementChild as HTMLElement;
      expect(eightDigit.querySelectorAll('.active')).toHaveLength(7);
      eight.unmount();

      const one = render(<Counter value={1} minLength={1} />);
      const oneDigit = one.getByRole('img').firstElementChild as HTMLElement;
      expect(oneDigit.querySelectorAll('.active')).toHaveLength(2);
    });
  });

  describe('prop: size', () => {
    it.each([
      ['sm', '1px'],
      ['md', '2px'],
      ['lg', '3px'],
      ['xl', '4px']
    ] as const)('sets --digit-pixel for %s', (size, expected) => {
      const { getByRole } = render(<Counter size={size} />);
      const digit = getByRole('img').firstElementChild as HTMLElement;

      expect(digit.style.getPropertyValue('--digit-pixel')).toBe(expected);
    });
  });
});
