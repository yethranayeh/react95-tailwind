import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { createRef } from 'react';

import { MessageBox } from './MessageBox';

const baseProps = {
  title: 'Confirm',
  buttons: [{ label: 'OK', default: true }, { label: 'Cancel' }]
};

describe('<MessageBox />', () => {
  it('should render a div with role alertdialog and the overlay classes', () => {
    const { container } = render(<MessageBox {...baseProps}>Body</MessageBox>);
    const root = container.firstElementChild as HTMLElement;

    expect(root.tagName).toBe('DIV');
    expect(root).toHaveAttribute('role', 'alertdialog');
    expect(root).toHaveClass('flex');
    expect(root).toHaveClass('p-[8px]');
    expect(root).toHaveClass('overflow-auto');
    expect(root).toHaveClass('z-50');
    expect(root).toHaveClass('fixed');
    expect(root).toHaveClass('inset-0');
    expect(root).toHaveAttribute('tabindex', '-1');
  });

  it('should link aria-labelledby to the title and aria-describedby to the body', () => {
    const { container } = render(<MessageBox {...baseProps}>Body</MessageBox>);
    const root = container.firstElementChild as HTMLElement;
    const titleId = root.getAttribute('aria-labelledby');
    const bodyId = root.getAttribute('aria-describedby');

    expect(titleId).toBeTruthy();
    expect(bodyId).toBeTruthy();

    const titleEl = document.getElementById(titleId as string);
    const bodyEl = document.getElementById(bodyId as string);

    expect(titleEl).toBeInTheDocument();
    expect(titleEl).toHaveTextContent('Confirm');
    expect(bodyEl).toBeInTheDocument();
    expect(bodyEl).toHaveTextContent('Body');
  });

  it('should keep its generated aria ids when the consumer passes its own', () => {
    const { container } = render(
      <MessageBox
        {...baseProps}
        aria-labelledby='consumer-title'
        aria-describedby='consumer-body'
      >
        Body
      </MessageBox>
    );
    const root = container.firstElementChild as HTMLElement;

    expect(root.getAttribute('aria-labelledby')).not.toBe('consumer-title');
    expect(root.getAttribute('aria-describedby')).not.toBe('consumer-body');
    expect(
      document.getElementById(root.getAttribute('aria-labelledby') as string)
    ).toHaveTextContent('Confirm');
  });

  it('should render the title with a title attribute and arbitrary children', () => {
    const { container, getByText } = render(
      <MessageBox {...baseProps}>
        <p>First paragraph</p>
        <p>Second paragraph</p>
      </MessageBox>
    );
    const root = container.firstElementChild as HTMLElement;
    const titleSpan = getByText('Confirm');

    expect(titleSpan).toHaveAttribute('title', 'Confirm');
    expect(titleSpan).toHaveClass('block');
    expect(titleSpan).toHaveClass('min-w-0');
    expect(titleSpan).toHaveClass('overflow-hidden');
    expect(titleSpan).toHaveClass('text-ellipsis');
    expect(titleSpan).toHaveClass('whitespace-nowrap');
    expect(
      document.getElementById(root.getAttribute('aria-labelledby') as string)
    ).toBeInTheDocument();
    expect(getByText('First paragraph')).toBeInTheDocument();
    expect(getByText('Second paragraph')).toBeInTheDocument();
  });

  it('should make the title unselectable but keep the message selectable', () => {
    const { container, getByText } = render(
      <MessageBox {...baseProps}>Body</MessageBox>
    );
    const root = container.firstElementChild as HTMLElement;
    const titleSpan = getByText('Confirm');
    const bodyEl = document.getElementById(
      root.getAttribute('aria-describedby') as string
    ) as HTMLElement;

    expect(titleSpan).toHaveClass('select-none');
    expect(bodyEl).not.toHaveClass('select-none');
  });

  it('should render the icon when present and omit it otherwise', () => {
    const { queryByTestId, rerender } = render(
      <MessageBox {...baseProps} icon={<span data-testid='icon'>!</span>}>
        Body
      </MessageBox>
    );
    const icon = queryByTestId('icon');

    expect(icon).toBeInTheDocument();
    expect(icon?.parentElement).toHaveClass('flex-none');
    expect(icon?.parentElement).toHaveClass('[&>img]:h-[32px]');
    expect(icon?.parentElement).toHaveClass('[&>img]:w-[32px]');
    expect(icon?.parentElement).toHaveClass('[&>img]:block');

    rerender(<MessageBox {...baseProps}>Body</MessageBox>);
    expect(queryByTestId('icon')).not.toBeInTheDocument();
  });

  it('should render the message row and body wrap classes', () => {
    const { container } = render(<MessageBox {...baseProps}>Body</MessageBox>);
    const root = container.firstElementChild as HTMLElement;
    const bodyEl = document.getElementById(
      root.getAttribute('aria-describedby') as string
    ) as HTMLElement;
    const messageRow = bodyEl.parentElement as HTMLElement;

    expect(messageRow).toHaveClass('flex');
    expect(messageRow).toHaveClass('items-center');
    expect(messageRow).toHaveClass('gap-[12px]');
    expect(messageRow).toHaveClass('px-[12px]');
    expect(messageRow).toHaveClass('py-[16px]');
    expect(messageRow).toHaveClass('leading-[1.4]');
    expect(bodyEl).toHaveClass('min-w-0');
    expect(bodyEl).toHaveClass('[overflow-wrap:anywhere]');
    expect(bodyEl).toHaveClass('[&_p]:m-0');
    expect(bodyEl).toHaveClass('[&_p:not(:last-child)]:mb-[8px]');
  });

  it('should render buttons in order and call their onClick handlers', async () => {
    const onOK = vi.fn();
    const onCancel = vi.fn();
    const user = userEvent.setup();
    render(
      <MessageBox
        title='Confirm'
        buttons={[
          { label: 'OK', onClick: onOK },
          { label: 'Cancel', onClick: onCancel, disabled: true },
          { label: 'Help' }
        ]}
      >
        Body
      </MessageBox>
    );
    const buttons = screen.getAllByRole('button');

    expect(buttons.map(button => button.textContent)).toEqual([
      'OK',
      'Cancel',
      'Help'
    ]);

    await user.click(buttons[0]);
    expect(onOK).toHaveBeenCalledTimes(1);

    expect(buttons[1]).toBeDisabled();
    await user.click(buttons[1]);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('should render the button row and button classes', () => {
    render(<MessageBox {...baseProps}>Body</MessageBox>);
    const ok = screen.getByRole('button', { name: 'OK' });
    const row = ok.parentElement as HTMLElement;

    expect(row).toHaveClass('flex');
    expect(row).toHaveClass('flex-wrap');
    expect(row).toHaveClass('justify-center');
    expect(row).toHaveClass('gap-[8px]');
    expect(row).toHaveClass('px-[12px]');
    expect(row).toHaveClass('pb-[12px]');
    expect(ok).toHaveClass('min-w-[75px]');
    expect(ok).toHaveClass('max-w-full');
    expect(ok).toHaveClass('[overflow-wrap:anywhere]');
    expect(ok).toHaveClass('h-auto');
  });

  it('should mark the default button primary and focus it', () => {
    render(
      <MessageBox
        title='Confirm'
        buttons={[
          { label: 'Cancel' },
          { label: 'OK', default: true },
          { label: 'Help' }
        ]}
      >
        Body
      </MessageBox>
    );
    const ok = screen.getByRole('button', { name: 'OK' });
    const cancel = screen.getByRole('button', { name: 'Cancel' });

    expect(ok).toHaveClass('button-primary');
    expect(cancel).not.toHaveClass('button-primary');
    expect(ok).toHaveFocus();
  });

  it('should fall back to the first button when none is default', () => {
    render(
      <MessageBox
        title='Confirm'
        buttons={[{ label: 'First' }, { label: 'Second' }]}
      >
        Body
      </MessageBox>
    );
    const first = screen.getByRole('button', { name: 'First' });
    const second = screen.getByRole('button', { name: 'Second' });

    expect(first).toHaveClass('button-primary');
    expect(second).not.toHaveClass('button-primary');
    expect(first).toHaveFocus();
  });

  it('should focus the first non-disabled button when the default one is disabled', () => {
    render(
      <MessageBox
        title='Confirm'
        buttons={[
          { label: 'OK', default: true, disabled: true },
          { label: 'Cancel' }
        ]}
      >
        Body
      </MessageBox>
    );

    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('should call onCancel on Escape and stop the event', () => {
    const onCancel = vi.fn();
    const parentKeyDown = vi.fn();
    render(
      <div onKeyDown={parentKeyDown}>
        <MessageBox {...baseProps} onCancel={onCancel}>
          Body
        </MessageBox>
      </div>
    );
    const root = screen.getByRole('alertdialog');

    const notPrevented = fireEvent.keyDown(root, { key: 'Escape' });

    expect(notPrevented).toBe(false);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(parentKeyDown).not.toHaveBeenCalled();
  });

  it('should leave Escape alone when onCancel is omitted', () => {
    const parentKeyDown = vi.fn();
    render(
      <div onKeyDown={parentKeyDown}>
        <MessageBox {...baseProps}>Body</MessageBox>
      </div>
    );
    const root = screen.getByRole('alertdialog');

    const notPrevented = fireEvent.keyDown(root, { key: 'Escape' });

    expect(notPrevented).toBe(true);
    expect(parentKeyDown).toHaveBeenCalledTimes(1);
  });

  it('should compose a consumer onKeyDown and onMouseDown', () => {
    const onKeyDown = vi.fn();
    const onMouseDown = vi.fn();
    render(
      <MessageBox
        {...baseProps}
        onKeyDown={onKeyDown}
        onMouseDown={onMouseDown}
      >
        Body
      </MessageBox>
    );
    const root = screen.getByRole('alertdialog');

    fireEvent.keyDown(root, { key: 'Tab' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);

    const notPrevented = fireEvent.mouseDown(root);
    expect(onMouseDown).toHaveBeenCalledTimes(1);
    expect(notPrevented).toBe(false);

    const buttonNotPrevented = fireEvent.mouseDown(
      screen.getByRole('button', { name: 'OK' })
    );
    expect(onMouseDown).toHaveBeenCalledTimes(2);
    expect(buttonNotPrevented).toBe(true);
  });

  it('should wrap Tab and Shift+Tab within the dialog', async () => {
    const user = userEvent.setup();
    render(<MessageBox {...baseProps}>Body</MessageBox>);
    const ok = screen.getByRole('button', { name: 'OK' });
    const cancel = screen.getByRole('button', { name: 'Cancel' });

    expect(ok).toHaveFocus();

    await user.tab();
    expect(cancel).toHaveFocus();

    await user.tab();
    expect(ok).toHaveFocus();

    await user.tab({ shift: true });
    expect(cancel).toHaveFocus();

    await user.tab({ shift: true });
    expect(ok).toHaveFocus();
  });

  it('should keep focus on the root and prevent Tab when there is nothing focusable', () => {
    render(
      <MessageBox title='Notice' buttons={[]}>
        Body
      </MessageBox>
    );
    const root = screen.getByRole('alertdialog');

    expect(root).toHaveFocus();

    const notPrevented = fireEvent.keyDown(root, { key: 'Tab' });
    expect(notPrevented).toBe(false);
    expect(root).toHaveFocus();

    const shiftNotPrevented = fireEvent.keyDown(root, {
      key: 'Tab',
      shiftKey: true
    });
    expect(shiftNotPrevented).toBe(false);
    expect(root).toHaveFocus();
  });

  it('should return focus to the previously focused element on unmount', () => {
    const { rerender } = render(<button>previous</button>);
    const previous = screen.getByRole('button', { name: 'previous' });

    act(() => previous.focus());
    expect(previous).toHaveFocus();

    rerender(
      <>
        <button>previous</button>
        <MessageBox {...baseProps}>Body</MessageBox>
      </>
    );
    expect(screen.getByRole('button', { name: 'OK' })).toHaveFocus();

    rerender(<button>previous</button>);
    expect(previous).toHaveFocus();
  });

  it('should render page placement with fixed inset-0 and aria-modal', () => {
    const { container } = render(
      <MessageBox {...baseProps} placement='page'>
        Body
      </MessageBox>
    );
    const root = container.firstElementChild as HTMLElement;

    expect(root).toHaveClass('fixed');
    expect(root).toHaveClass('inset-0');
    expect(root).toHaveAttribute('aria-modal', 'true');
  });

  it('should render window placement with absolute inset-0 and no aria-modal', () => {
    const { container } = render(
      <MessageBox {...baseProps} placement='window'>
        Body
      </MessageBox>
    );
    const root = container.firstElementChild as HTMLElement;

    expect(root).toHaveClass('absolute');
    expect(root).toHaveClass('inset-0');
    expect(root).not.toHaveClass('fixed');
    expect(root).not.toHaveAttribute('aria-modal');
  });

  it('should guard focus outside the root in page placement', () => {
    render(
      <>
        <button>outside</button>
        <MessageBox {...baseProps} placement='page'>
          Body
        </MessageBox>
      </>
    );
    const outside = screen.getByRole('button', { name: 'outside' });
    const root = screen.getByRole('alertdialog');

    act(() => outside.focus());

    expect(root).toHaveFocus();
  });

  it('should leave the rest of the page usable in window placement', () => {
    render(
      <>
        <button>outside</button>
        <MessageBox {...baseProps} placement='window'>
          Body
        </MessageBox>
      </>
    );
    const outside = screen.getByRole('button', { name: 'outside' });

    act(() => outside.focus());

    expect(outside).toHaveFocus();
  });

  it('should forward its ref to the root', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <MessageBox {...baseProps} ref={ref}>
        Body
      </MessageBox>
    );

    expect(ref.current).toBe(container.firstElementChild);
  });

  it('should apply className, style and other props to the root, merging className last', () => {
    const { container } = render(
      <MessageBox
        {...baseProps}
        className='custom-class z-10'
        style={{ top: 4 }}
        data-testid='msg'
        aria-label='root-label'
      >
        Body
      </MessageBox>
    );
    const root = container.firstElementChild as HTMLElement;

    expect(root).toHaveClass('custom-class');
    expect(root).toHaveClass('z-10');
    expect(root).not.toHaveClass('z-50');
    expect(root).toHaveClass('flex');
    expect(root).toHaveStyle({ top: '4px' });
    expect(root).toHaveAttribute('data-testid', 'msg');
    expect(root).toHaveAttribute('aria-label', 'root-label');
  });

  it('should render the polymorphic `as` element for the root', () => {
    const { container } = render(
      <MessageBox {...baseProps} as='section'>
        Body
      </MessageBox>
    );
    const root = container.firstElementChild as HTMLElement;

    expect(root.tagName).toBe('SECTION');
    expect(root).toHaveAttribute('role', 'alertdialog');
    expect(root).toHaveClass('flex');
  });

  it('should allow role and tabIndex overrides', () => {
    render(
      <MessageBox {...baseProps} role='dialog' tabIndex={0}>
        Body
      </MessageBox>
    );
    const root = screen.getByRole('dialog');

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(root).toHaveAttribute('tabindex', '0');
  });

  it('should set displayName', () => {
    expect(MessageBox.displayName).toBe('MessageBox');
  });
});
