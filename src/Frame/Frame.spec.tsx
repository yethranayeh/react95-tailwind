import { render } from '@testing-library/react';
import React from 'react';

import { Frame, type FrameProps } from './Frame';

describe('<Frame />', () => {
  it('should render frame', () => {
    const { container } = render(<Frame />);
    const frame = container.firstElementChild;

    expect(frame).toBeInTheDocument();
  });

  it('should render custom styles', () => {
    const { container } = render(
      <Frame style={{ backgroundColor: 'papayawhip' }} />
    );
    const frame = container.firstElementChild;

    expect(frame).toHaveAttribute('style', 'background-color: papayawhip;');
  });

  it('should render children', async () => {
    const { findByText } = render(
      <Frame>
        <span>Cool frame</span>
      </Frame>
    );
    const content = await findByText(/cool frame/i);

    expect(content).toBeInTheDocument();
  });

  it('should render custom props', () => {
    const customProps = { title: 'frame' };
    const { container } = render(<Frame {...customProps} />);
    const frame = container.firstElementChild;

    expect(frame).toHaveAttribute('title', 'frame');
  });

  it('should render variant and shadow as classes', () => {
    const { container, rerender } = render(<Frame />);
    const frame = container.firstElementChild;

    expect(frame).toHaveClass('border-window');

    rerender(<Frame variant='button' />);

    expect(frame).toHaveClass('border-raised');

    rerender(<Frame variant='field' shadow />);

    expect(frame).toHaveClass('border-field');
    expect(frame).toHaveClass('bg-canvas');
    expect(frame).toHaveClass('frame-shadow');
  });

  it('should render the raised variant as a non-interactive div', () => {
    const { container } = render(<Frame variant='raised' />);
    const frame = container.firstElementChild;

    expect(frame?.tagName).toBe('DIV');
    expect(frame).toHaveClass('border-raised');
    expect(frame).toHaveClass('bg-material');
    expect(frame).not.toHaveAttribute('role');
    expect(frame).not.toHaveAttribute('type');
  });

  it('should render the base box styles as classes', () => {
    const { container } = render(<Frame />);
    const frame = container.firstElementChild;

    expect(frame).toHaveClass('relative');
    expect(frame).toHaveClass('box-border');
    expect(frame).toHaveClass('inline-block');
    expect(frame).toHaveClass('bg-material');
    expect(frame).toHaveClass('text-material-text');
    expect(frame).toHaveClass('text-[1rem]');
  });

  it('should map every variant to the reference bevel classes', () => {
    const expected: Record<string, string[]> = {
      window: ['border-window'],
      raised: ['border-raised'],
      button: ['border-raised'],
      field: ['border-field', 'bg-canvas', 'text-canvas-text'],
      status: ['border-status'],
      // Deprecated
      outside: ['border-window'],
      inside: ['border-raised'],
      well: ['border-status']
    };

    const { container, rerender } = render(<Frame />);
    const frame = container.firstElementChild;

    Object.entries(expected).forEach(([variant, classes]) => {
      rerender(<Frame variant={variant as FrameProps['variant']} />);

      classes.forEach(className => {
        expect(frame).toHaveClass(className);
      });
    });
  });

  it('should render a custom element', () => {
    const { container } = render(<Frame as='section' />);
    const frame = container.firstElementChild;

    expect(frame?.tagName).toBe('SECTION');
  });
});
