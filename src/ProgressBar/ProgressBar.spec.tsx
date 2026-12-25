import { fireEvent, render, waitFor } from '@testing-library/react';
import React, { createRef } from 'react';

import { ProgressBar } from './ProgressBar';

describe('<ProgressBar />', () => {
  it('renders ProgressBar with role and aria values', () => {
    const { getByRole } = render(<ProgressBar value={32} />);

    const progressBar = getByRole('progressbar');

    expect(progressBar).toBeInTheDocument();
    expect(progressBar).toHaveAttribute('aria-valuenow', '32');
    expect(progressBar).toHaveAttribute('aria-valuemin', '0');
    expect(progressBar).toHaveAttribute('aria-valuemax', '100');
  });

  it('omits aria-valuenow and value text when value is omitted', () => {
    const { getByRole, queryByTestId } = render(<ProgressBar />);

    const progressBar = getByRole('progressbar');

    expect(progressBar).not.toHaveAttribute('aria-valuenow');
    expect(queryByTestId('defaultProgress1')).toBeEmptyDOMElement();
    expect(queryByTestId('defaultProgress2')).toBeEmptyDOMElement();
  });

  it('makes its text unselectable by default', () => {
    const { getByRole } = render(<ProgressBar value={32} />);

    expect(getByRole('progressbar')).toHaveClass('select-none');
  });

  it('lets select-text replace select-none through className', () => {
    const { getByRole } = render(
      <ProgressBar value={32} className='select-text' />
    );
    const progressBar = getByRole('progressbar');

    expect(progressBar).not.toHaveClass('select-none');
    expect(progressBar).toHaveClass('select-text');
  });

  describe('prop: variant', () => {
    describe('variant: "default"', () => {
      it('displays current percentage value', () => {
        const value = 32;
        const { queryByTestId } = render(<ProgressBar value={value} />);

        expect(queryByTestId('defaultProgress1')?.textContent).toBe(
          `${value}%`
        );
        expect(queryByTestId('defaultProgress2')?.textContent).toBe(
          `${value}%`
        );

        expect(queryByTestId('defaultProgress2')).toHaveStyle({
          clipPath: 'polygon(0 0, 32% 0, 32% 100%, 0 100%)'
        });

        expect(queryByTestId('indeterminateProgress')).not.toBeInTheDocument();
      });

      it('shows 0% when value is 0', () => {
        const { queryByTestId } = render(<ProgressBar value={0} />);

        expect(queryByTestId('defaultProgress1')?.textContent).toBe('0%');
        expect(queryByTestId('defaultProgress2')?.textContent).toBe('0%');
      });
    });

    describe('variant: "tile"', () => {
      it('renders "tile" progress', () => {
        const { queryByTestId } = render(<ProgressBar variant='tile' />);

        expect(queryByTestId('defaultProgress1')).not.toBeInTheDocument();
        expect(queryByTestId('defaultProgress2')).not.toBeInTheDocument();
        expect(queryByTestId('tileProgress')).toBeInTheDocument();
      });

      it('renders a tile count that follows the measured width', async () => {
        const value = 50;
        const { queryByTestId } = render(
          <ProgressBar variant='tile' value={value} />
        );
        const tileProgress = queryByTestId('tileProgress') as HTMLElement;

        tileProgress.getBoundingClientRect = () =>
          ({ width: 170, height: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;

        fireEvent(window, new Event('resize'));

        const expected = Math.round(((value / 100) * 170) / 17);
        await waitFor(() => {
          expect(tileProgress.querySelectorAll('span')).toHaveLength(expected);
        });
        expect(expected).toBe(5);
      });
    });
  });

  describe('prop: value clamping', () => {
    it('clamps a value above 100 to 100 for aria and text', () => {
      const { getByRole, queryByTestId } = render(<ProgressBar value={150} />);

      expect(getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
      expect(queryByTestId('defaultProgress1')?.textContent).toBe('100%');
      expect(queryByTestId('defaultProgress2')?.textContent).toBe('100%');
    });

    it('clamps a negative value to 0 for aria and text', () => {
      const { getByRole, queryByTestId } = render(<ProgressBar value={-5} />);

      expect(getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
      expect(queryByTestId('defaultProgress1')?.textContent).toBe('0%');
      expect(queryByTestId('defaultProgress2')?.textContent).toBe('0%');
    });

    it('treats NaN as the indeterminate state', () => {
      const { getByRole, queryByTestId } = render(<ProgressBar value={NaN} />);
      const progressBar = getByRole('progressbar');

      expect(progressBar).not.toHaveAttribute('aria-valuenow');
      expect(queryByTestId('defaultProgress1')).toBeEmptyDOMElement();
      expect(queryByTestId('defaultProgress2')).toBeEmptyDOMElement();
      expect(queryByTestId('defaultProgress2')).toHaveStyle({
        clipPath: 'polygon(0 0, 0% 0, 0% 100%, 0 100%)'
      });
    });

    it('treats Infinity as the indeterminate state', () => {
      const { getByRole, queryByTestId } = render(
        <ProgressBar value={Infinity} />
      );
      const progressBar = getByRole('progressbar');

      expect(progressBar).not.toHaveAttribute('aria-valuenow');
      expect(queryByTestId('defaultProgress1')).toBeEmptyDOMElement();
      expect(queryByTestId('defaultProgress2')).toBeEmptyDOMElement();
      expect(queryByTestId('defaultProgress2')).toHaveStyle({
        clipPath: 'polygon(0 0, 0% 0, 0% 100%, 0 100%)'
      });
    });

    it('keeps a valid in-range value unchanged', () => {
      const { getByRole, queryByTestId } = render(<ProgressBar value={32} />);

      expect(getByRole('progressbar')).toHaveAttribute('aria-valuenow', '32');
      expect(queryByTestId('defaultProgress1')?.textContent).toBe('32%');
      expect(queryByTestId('defaultProgress2')?.textContent).toBe('32%');
    });
  });

  describe('prop: hideValue', () => {
    it('renders progress bars, but does not show value', () => {
      const value = 32;
      const { queryByTestId } = render(
        <ProgressBar hideValue value={value} />
      );

      expect(queryByTestId('defaultProgress1')).toBeInTheDocument();
      expect(queryByTestId('defaultProgress2')).toBeInTheDocument();
      expect(queryByTestId('defaultProgress1')).toBeEmptyDOMElement();
      expect(queryByTestId('defaultProgress2')).toBeEmptyDOMElement();
    });
  });

  it('forwards ref and spreads root props without leaking component props', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByRole } = render(
      <ProgressBar
        ref={ref}
        className='custom-class'
        style={{ backgroundColor: 'papayawhip' }}
        title='potatoe'
        variant='default'
        shadow={false}
        hideValue
        value={32}
      />
    );
    const progressBar = getByRole('progressbar');

    expect(ref.current).toBe(progressBar);
    expect(progressBar).toHaveClass('custom-class');
    expect(progressBar.style.backgroundColor).toBe('papayawhip');
    expect(progressBar).toHaveAttribute('title', 'potatoe');
    expect(progressBar).not.toHaveAttribute('variant');
    expect(progressBar).not.toHaveAttribute('shadow');
    expect(progressBar).not.toHaveAttribute('hideValue');
    expect(progressBar).not.toHaveAttribute('value');
  });
});
