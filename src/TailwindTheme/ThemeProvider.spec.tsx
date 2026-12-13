import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import { renderToString } from 'react-dom/server';

import type { Theme } from '../types';
import { ThemeProvider, useTheme } from './ThemeProvider';
import { themes } from './themes';

type Scope = ReturnType<typeof useTheme>;

const ScopedProbe = ({ 'data-testid': testId = 'probe' }: { 'data-testid'?: string }) => {
  const { theme } = useTheme();

  return (
    <span data-testid={testId} data-name={theme.name} data-material={theme.material} />
  );
};

const SwitchingProbe = () => {
  const { theme, setTheme } = useTheme();

  return (
    <span data-testid='probe' data-name={theme.name}>
      {theme.name}
      <button type='button' onClick={() => setTheme('candy')}>
        candy
      </button>
    </span>
  );
};

const scopeOf = (container: HTMLElement): HTMLElement =>
  container.querySelector('[data-theme]') as HTMLElement;

describe('<ThemeProvider />', () => {
  it('renders the initial theme into server markup', () => {
    const html = renderToString(
      <ThemeProvider theme='blue'>
        <ScopedProbe />
      </ThemeProvider>
    );

    expect(html).toContain('data-theme="blue"');
    expect(html).toContain('display:contents');
    expect(html).toContain(`data-name="${themes.blue.name}"`);
    expect(html).toContain(`data-material="${themes.blue.material}"`);
    expect(themes.blue.name).toBe('blue');
  });

  it('hydrates the server markup without warnings', () => {
    const ui = (
      <ThemeProvider theme='blue'>
        <ScopedProbe />
      </ThemeProvider>
    );
    const html = renderToString(ui);
    const container = document.createElement('div');

    document.body.appendChild(container);
    container.innerHTML = html;

    const serverScope = scopeOf(container);
    const serverMarkup = serverScope.outerHTML;
    const messages: string[] = [];
    const spy = vi
      .spyOn(console, 'error')
      .mockImplementation((...args: unknown[]) => {
        messages.push(args.map(String).join(' '));
      });

    try {
      render(ui, { container, hydrate: true });
    } finally {
      spy.mockRestore();
    }

    expect(scopeOf(container)).toBe(serverScope);
    expect(scopeOf(container).outerHTML).toBe(serverMarkup);
    expect(scopeOf(container)).toHaveAttribute('data-theme', 'blue');
    expect(messages.filter(message => /hydrat/i.test(message))).toEqual([]);

    container.remove();
  });

  it('updates the hook and the scope on setTheme', () => {
    const { container, getByRole, getByTestId } = render(
      <ThemeProvider theme='original'>
        <SwitchingProbe />
      </ThemeProvider>
    );

    expect(getByTestId('probe')).toHaveAttribute('data-name', 'original');
    expect(scopeOf(container)).toHaveAttribute('data-theme', 'original');

    fireEvent.click(getByRole('button', { name: 'candy' }));

    expect(getByTestId('probe')).toHaveAttribute('data-name', 'candy');
    expect(scopeOf(container)).toHaveAttribute('data-theme', 'candy');
  });

  it('lets a changed theme prop win over an earlier setTheme', () => {
    const { container, getByRole, getByTestId, rerender } = render(
      <ThemeProvider theme='original'>
        <SwitchingProbe />
      </ThemeProvider>
    );

    fireEvent.click(getByRole('button', { name: 'candy' }));

    expect(scopeOf(container)).toHaveAttribute('data-theme', 'candy');

    rerender(
      <ThemeProvider theme='blue'>
        <SwitchingProbe />
      </ThemeProvider>
    );

    expect(getByTestId('probe')).toHaveAttribute('data-name', 'blue');
    expect(scopeOf(container)).toHaveAttribute('data-theme', 'blue');
  });

  it('scopes nested providers independently', () => {
    const { container, getByTestId } = render(
      <ThemeProvider theme='original'>
        <ScopedProbe data-testid='outer' />
        <ThemeProvider theme='candy'>
          <ScopedProbe data-testid='inner' />
        </ThemeProvider>
      </ThemeProvider>
    );

    expect(getByTestId('outer')).toHaveAttribute('data-name', 'original');
    expect(getByTestId('inner')).toHaveAttribute('data-name', 'candy');

    const scopes = container.querySelectorAll('[data-theme]');

    expect(scopes).toHaveLength(2);
    expect(scopes[0]).toHaveAttribute('data-theme', 'original');
    expect(scopes[1]).toHaveAttribute('data-theme', 'candy');
  });

  it('restores the inherited theme when a nested provider unmounts', () => {
    const outer = (
      <ThemeProvider theme='original'>
        <ScopedProbe />
      </ThemeProvider>
    );
    const nested = (
      <ThemeProvider theme='original'>
        <ThemeProvider theme='candy'>
          <ScopedProbe />
        </ThemeProvider>
      </ThemeProvider>
    );

    const { container, getByTestId, rerender } = render(nested);

    expect(getByTestId('probe')).toHaveAttribute('data-name', 'candy');
    expect(container.querySelector('[data-theme="candy"]')).not.toBeNull();

    rerender(outer);

    expect(getByTestId('probe')).toHaveAttribute('data-name', 'original');
    expect(container.querySelector('[data-theme="candy"]')).toBeNull();
    expect(scopeOf(container)).toHaveAttribute('data-theme', 'original');
  });

  it('applies a custom theme as inline custom properties', () => {
    const custom: Theme = {
      ...themes.blue,
      name: 'customBlue',
      material: 'rgb(1, 2, 3)',
      borderLightest: 'rgb(4, 5, 6)'
    };
    let seen: Theme | undefined;
    const CaptureProbe = () => {
      seen = useTheme().theme;

      return null;
    };
    const { container } = render(
      <ThemeProvider theme={custom}>
        <CaptureProbe />
      </ThemeProvider>
    );
    const scope = scopeOf(container);

    expect(scope).toHaveAttribute('data-theme', 'customBlue');
    expect(scope.style.getPropertyValue('--t-name')).toBe('customBlue');
    expect(scope.style.getPropertyValue('--t-material')).toBe('rgb(1, 2, 3)');
    expect(scope.style.getPropertyValue('--t-border-lightest')).toBe(
      'rgb(4, 5, 6)'
    );
    expect(scope.getAttribute('style')).toContain('--t-material: rgb(1, 2, 3)');
    expect(scope.getAttribute('style')).toContain(
      '--t-border-lightest: rgb(4, 5, 6)'
    );
    expect(seen).toBe(custom);
  });

  it('never writes document.documentElement and defaults outside a provider', () => {
    document.documentElement.removeAttribute('data-theme');

    const { getByRole } = render(
      <ThemeProvider theme='candy'>
        <SwitchingProbe />
      </ThemeProvider>
    );

    fireEvent.click(getByRole('button', { name: 'candy' }));

    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);

    let outside: Scope | undefined;
    const Outside = () => {
      outside = useTheme();

      return null;
    };

    render(<Outside />);

    expect(outside?.theme).toBe(themes.original);
    expect(typeof outside?.setTheme).toBe('function');
    expect(() => outside?.setTheme('aiee')).not.toThrow();
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});
