// Ported from the inherited jest/CSS-in-JS suite: plain `render`, no
// ThemeProvider and no style rules.
import { act, fireEvent, render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Touch } from '../../test/utils';
import { Slider } from './Slider';

type SliderRect = {
  width: number;
  height: number;
  bottom: number;
  left: number;
};

function createTouches(
  touches: { identifier: number; clientX?: number; clientY?: number }[]
) {
  return {
    changedTouches: touches.map(touch => new Touch(touch))
  };
}

const focusElement = (element: HTMLElement) => {
  act(() => {
    element.focus();
  });
};

describe('<Slider />', () => {
  let rect: SliderRect;

  beforeEach(() => {
    rect = { width: 100, height: 20, bottom: 20, left: 0 };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          width: rect.width,
          height: rect.height,
          bottom: rect.bottom,
          left: rect.left
        } as DOMRect)
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should call handlers', () => {
    const handleChange = vi.fn();
    const handleChangeCommitted = vi.fn();

    const { container, getByRole } = render(
      <Slider
        onChange={handleChange}
        onChangeCommitted={handleChangeCommitted}
        value={0}
      />
    );

    const slider = container.firstElementChild as HTMLElement;
    fireEvent.mouseDown(slider);
    fireEvent.mouseUp(document.body);

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChangeCommitted).toHaveBeenCalledTimes(1);

    focusElement(getByRole('slider'));
    const focusedSlider = document.activeElement as HTMLElement;
    fireEvent.keyDown(focusedSlider, {
      key: 'Home'
    });
    expect(handleChange).toHaveBeenCalledTimes(2);
    expect(handleChangeCommitted).toHaveBeenCalledTimes(2);
  });

  it('should only listen to changes from the same touchpoint', () => {
    const handleChange = vi.fn();
    const handleChangeCommitted = vi.fn();
    const { container } = render(
      <Slider
        onChange={handleChange}
        onChangeCommitted={handleChangeCommitted}
        value={0}
      />
    );

    const slider = container.firstElementChild as HTMLElement;
    fireEvent.touchStart(slider, createTouches([{ identifier: 1 }]));
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChangeCommitted).not.toHaveBeenCalled();

    fireEvent.touchEnd(document.body, createTouches([{ identifier: 2 }]));
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChangeCommitted).not.toHaveBeenCalled();

    fireEvent.touchMove(document.body, createTouches([{ identifier: 1 }]));
    expect(handleChange).toHaveBeenCalledTimes(2);
    expect(handleChangeCommitted).toHaveBeenCalledTimes(0);

    fireEvent.touchMove(document.body, createTouches([{ identifier: 2 }]));
    expect(handleChange).toHaveBeenCalledTimes(2);
    expect(handleChangeCommitted).toHaveBeenCalledTimes(0);

    fireEvent.touchEnd(document.body, createTouches([{ identifier: 1 }]));
    expect(handleChange).toHaveBeenCalledTimes(2);
    expect(handleChangeCommitted).toHaveBeenCalledTimes(1);
  });

  it('defaults to horizontal orientation', () => {
    const { getByRole } = render(<Slider defaultValue={0} />);

    expect(getByRole('slider')).toHaveAttribute(
      'aria-orientation',
      'horizontal'
    );
  });

  it('should forward mouseDown', () => {
    const handleMouseDown = vi.fn();
    const { container } = render(
      <Slider onMouseDown={handleMouseDown} defaultValue={0} />
    );
    const slider = container.firstElementChild as HTMLElement;
    fireEvent.mouseDown(slider);
    expect(handleMouseDown).toHaveBeenCalledTimes(1);
  });

  describe('pointer drag', () => {
    it('updates on document mousemove and commits once on document mouseup', () => {
      const handleChange = vi.fn();
      const handleChangeCommitted = vi.fn();
      const { container, getByRole } = render(
        <Slider
          defaultValue={0}
          onChange={handleChange}
          onChangeCommitted={handleChangeCommitted}
        />
      );
      const slider = container.firstElementChild as HTMLElement;

      fireEvent.mouseDown(slider, { clientX: 10 });
      expect(getByRole('slider')).toHaveAttribute('aria-valuenow', '10');

      fireEvent.mouseMove(document.body, { clientX: 50 });
      expect(getByRole('slider')).toHaveAttribute('aria-valuenow', '50');
      expect(handleChange).toHaveBeenLastCalledWith(50);

      fireEvent.mouseUp(document.body, { clientX: 50 });
      expect(handleChangeCommitted).toHaveBeenCalledTimes(1);
      expect(handleChangeCommitted).toHaveBeenCalledWith(50);
    });
  });

  describe('prop: step', () => {
    it('should handle a null step', () => {
      const { getByRole, container } = render(
        <Slider
          step={null}
          marks={[{ value: 0 }, { value: 20 }, { value: 30 }]}
          defaultValue={0}
        />
      );
      const slider = container.firstElementChild as HTMLElement;
      // mocking containers size
      const thumb = getByRole('slider');

      fireEvent.touchStart(
        slider,
        createTouches([{ identifier: 1, clientX: 22, clientY: 0 }])
      );
      expect(thumb).toHaveAttribute('aria-valuenow', '20');

      focusElement(thumb);
      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'ArrowUp'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '30');

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'ArrowDown'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '20');
    });
  });

  describe('prop: disabled', () => {
    it('should render disabled slider', () => {
      const { getByRole, container } = render(
        <Slider
          step={null}
          marks={[{ value: 0 }, { value: 20 }, { value: 30 }]}
          defaultValue={0}
          disabled
        />
      );
      const slider = container.firstElementChild as HTMLElement;
      const thumb = getByRole('slider');
      // jsdom does not load the Tailwind stylesheet, so the utility class is
      // the observable equivalent of the inherited computed style.
      expect(slider).toHaveClass('pointer-events-none');
      expect(slider).not.toHaveClass('pointer-events-auto');
      expect(thumb).toHaveAttribute('aria-disabled', 'true');
      expect(thumb).not.toHaveAttribute('tabindex');
    });

    it('leaves the enabled thumb tabbable', () => {
      const { getByRole } = render(<Slider defaultValue={20} />);
      const thumb = getByRole('slider');

      expect(thumb).toHaveAttribute('tabindex', '0');
      expect(thumb.tabIndex).toBe(0);

      act(() => {
        thumb.focus();
      });

      expect(thumb).toHaveFocus();
    });

    it('keeps the disabled wrapper and thumb unfocusable', () => {
      const { getByRole, container } = render(
        <Slider step={null} marks={[{ value: 20 }]} defaultValue={20} disabled />
      );
      const slider = container.firstElementChild as HTMLElement;
      const thumb = getByRole('slider');

      expect(thumb).toHaveAttribute('aria-disabled', 'true');
      expect(thumb).not.toHaveAttribute('tabindex');
      expect(slider).not.toHaveAttribute('tabindex');

      act(() => {
        slider.focus();
        thumb.focus();
      });

      expect(document.activeElement).not.toBe(slider);
      expect(document.activeElement).not.toBe(thumb);
    });
  });

  describe('keyboard', () => {
    it('should handle all the keys', () => {
      const { getByRole } = render(<Slider defaultValue={50} />);
      const thumb = getByRole('slider');
      focusElement(thumb);

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'Home'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '0');

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'End'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '100');

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'PageDown'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '90');

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'Escape'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '90');

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'PageUp'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '100');
    });

    const moveLeftEvent = {
      key: 'ArrowLeft'
    };
    const moveRightEvent = {
      key: 'ArrowRight'
    };

    it('should use min as the step origin', () => {
      const { getByRole } = render(
        <Slider defaultValue={4} step={2} max={12} min={2} />
      );
      const thumb = getByRole('slider');
      focusElement(thumb);

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '6');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveLeftEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '4');

      expect(thumb.style.left).toBe('20%');
    });

    it('should reach right edge value', () => {
      const { getByRole } = render(
        <Slider defaultValue={90} min={6} max={108} step={10} />
      );
      const thumb = getByRole('slider');
      focusElement(thumb);

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '96');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '106');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '108');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveLeftEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '96');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveLeftEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '86');
    });

    it('should reach left edge value', () => {
      const { getByRole } = render(
        <Slider defaultValue={20} min={6} max={108} step={10} />
      );
      const thumb = getByRole('slider');
      focusElement(thumb);

      fireEvent.keyDown(document.activeElement as HTMLElement, moveLeftEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '6');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '16');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '26');
    });

    it('should round value to step precision', () => {
      const { getByRole } = render(
        <Slider defaultValue={0.2} min={0} max={1} step={0.1} />
      );
      const thumb = getByRole('slider');
      focusElement(thumb);

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '0.3');
    });

    it('should not fail to round value to step precision when step is very small', () => {
      const { getByRole } = render(
        <Slider
          defaultValue={0.00000002}
          min={0}
          max={0.00000005}
          step={0.00000001}
        />
      );
      const thumb = getByRole('slider');
      focusElement(thumb);

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '3e-8');
    });

    it('should not fail to round value to step precision when step is very small and negative', () => {
      const { getByRole } = render(
        <Slider
          defaultValue={-0.00000002}
          min={-0.00000005}
          max={0}
          step={0.00000001}
        />
      );
      const thumb = getByRole('slider');
      focusElement(thumb);

      fireEvent.keyDown(document.activeElement as HTMLElement, moveLeftEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '-3e-8');
    });

    it('does not move on PageUp/PageDown with marks when step is null', () => {
      const { getByRole } = render(
        <Slider
          step={null}
          marks={[{ value: 0 }, { value: 20 }, { value: 30 }]}
          defaultValue={0}
        />
      );
      const thumb = getByRole('slider');
      act(() => {
        thumb.focus();
      });

      fireEvent.keyDown(thumb, { key: 'PageUp' });
      expect(thumb).toHaveAttribute('aria-valuenow', '0');

      fireEvent.keyDown(thumb, { key: 'PageDown' });
      expect(thumb).toHaveAttribute('aria-valuenow', '0');
    });

    it('moves by 10% of the range on PageUp/PageDown with marks and a numeric step', () => {
      const { getByRole } = render(
        <Slider
          marks={[{ value: 0 }, { value: 50 }, { value: 100 }]}
          defaultValue={50}
        />
      );
      const thumb = getByRole('slider');
      act(() => {
        thumb.focus();
      });

      fireEvent.keyDown(thumb, { key: 'PageUp' });
      expect(thumb).toHaveAttribute('aria-valuenow', '60');

      fireEvent.keyDown(thumb, { key: 'PageDown' });
      expect(thumb).toHaveAttribute('aria-valuenow', '50');
    });
  });

  describe('prop: orientation', () => {
    it('when vertical, should render with aria-orientation attribute set to "vertical" ', () => {
      const { getByRole } = render(
        <Slider orientation='vertical' defaultValue={0} />
      );

      expect(getByRole('slider')).toHaveAttribute(
        'aria-orientation',
        'vertical'
      );
    });

    it('should report the right position', () => {
      rect = { width: 20, height: 100, bottom: 100, left: 0 };
      const handleChange = vi.fn();
      const { container } = render(
        <Slider
          orientation='vertical'
          defaultValue={20}
          onChange={handleChange}
        />
      );

      const slider = container.firstElementChild as HTMLElement;

      fireEvent.touchStart(
        slider,
        createTouches([{ identifier: 1, clientX: 0, clientY: 20 }])
      );
      fireEvent.touchMove(
        document.body,
        createTouches([{ identifier: 1, clientX: 0, clientY: 22 }])
      );

      expect(handleChange).toHaveBeenCalledTimes(2);
      expect(handleChange.mock.calls[0][0]).toBe(80);
      expect(handleChange.mock.calls[1][0]).toBe(78);
    });
  });

  describe('prop: marks', () => {
    it('displays only ticks when marks is set to "true"', () => {
      const { queryAllByTestId } = render(
        <Slider marks defaultValue={0} min={0} max={6} />
      );
      const ticks = queryAllByTestId('tick');
      const marks = queryAllByTestId('mark');

      expect(ticks.length).toBe(7);
      expect(marks.length).toBe(0);
    });

    it('displays marks passed as prop', () => {
      const { queryAllByTestId } = render(
        <Slider
          defaultValue={0}
          marks={[
            { value: 0, label: 'zero' },
            { value: 20, label: 'twenty' },
            { value: 30, label: 'thirty' }
          ]}
        />
      );
      const marks = queryAllByTestId('mark');

      expect(marks[0]).toHaveClass('select-none');
      expect(marks[0].textContent).toBe('zero');
      expect(marks[1].textContent).toBe('twenty');
      expect(marks[2].textContent).toBe('thirty');
    });
  });

  describe('aria-valuetext', () => {
    const labels = [
      { value: 0, label: '0°C' },
      { value: 2, label: '2°C' },
      { value: 4, label: '4°C' }
    ];

    it('uses the label of the matching mark', () => {
      const { getByRole } = render(
        <Slider marks={labels} defaultValue={2} />
      );

      expect(getByRole('slider')).toHaveAttribute('aria-valuetext', '2°C');
    });

    it('is absent when no mark matches the value', () => {
      const { getByRole } = render(
        <Slider marks={labels} defaultValue={1} />
      );

      expect(getByRole('slider')).not.toHaveAttribute('aria-valuetext');
    });

    it('is absent when the marks have no labels', () => {
      const { getByRole } = render(
        <Slider marks={[{ value: 0 }, { value: 20 }]} defaultValue={0} />
      );

      expect(getByRole('slider')).not.toHaveAttribute('aria-valuetext');
    });

    it('lets a consumer aria-valuetext win on the thumb, not the wrapper', () => {
      const { container, getByRole } = render(
        <Slider marks={labels} defaultValue={2} aria-valuetext='custom' />
      );
      const wrapper = container.firstElementChild as HTMLElement;
      const thumb = getByRole('slider');

      expect(thumb).toHaveAttribute('aria-valuetext', 'custom');
      expect(wrapper).not.toHaveAttribute('aria-valuetext');
    });
  });

  describe('focus visibility', () => {
    it('adds slider-focused after mouseDown on the wrapper', () => {
      const { container } = render(<Slider defaultValue={0} />);
      const wrapper = container.firstElementChild as HTMLElement;
      expect(wrapper).not.toHaveClass('slider-focused');

      fireEvent.mouseDown(wrapper);

      expect(wrapper).toHaveClass('slider-focused');
    });

    it('adds slider-focused after a keyboard interaction on the focused thumb', () => {
      const { container, getByRole } = render(<Slider defaultValue={50} />);
      const wrapper = container.firstElementChild as HTMLElement;
      const thumb = getByRole('slider');

      act(() => {
        thumb.focus();
      });
      fireEvent.keyDown(thumb, { key: 'ArrowRight' });

      expect(wrapper).toHaveClass('slider-focused');
    });

    it('adds slider-focused through the thumb onFocus path when :focus-visible matches', () => {
      const originalMatches = HTMLElement.prototype.matches;
      const matches = vi
        .spyOn(HTMLElement.prototype, 'matches')
        .mockImplementation(function (this: HTMLElement, selector: string) {
          if (selector === ':focus-visible') {
            return true;
          }
          return originalMatches.call(this, selector);
        });
      const { container, getByRole } = render(<Slider defaultValue={50} />);
      const wrapper = container.firstElementChild as HTMLElement;
      const thumb = getByRole('slider');

      try {
        act(() => {
          thumb.focus();
        });

        expect(wrapper).toHaveClass('slider-focused');
      } finally {
        matches.mockRestore();
      }
    });

    it('removes slider-focused on blur and runs the focus-visible teardown path', () => {
      const setTimeoutSpy = vi.spyOn(window, 'setTimeout');
      const { container, getByRole } = render(<Slider defaultValue={50} />);
      const wrapper = container.firstElementChild as HTMLElement;
      const thumb = getByRole('slider');

      fireEvent.mouseDown(wrapper);
      expect(wrapper).toHaveClass('slider-focused');

      act(() => {
        thumb.blur();
      });

      expect(wrapper).not.toHaveClass('slider-focused');
      expect(
        setTimeoutSpy.mock.calls.some(([, delay]) => delay === 100)
      ).toBe(true);
    });
  });

  describe('attributes and hidden input', () => {
    it('renders slider attributes and a hidden input', () => {
      const { container, getByRole } = render(
        <Slider
          name='volume'
          defaultValue={30}
          min={10}
          max={60}
        />
      );
      const thumb = getByRole('slider');
      const input = container.querySelector(
        'input[type="hidden"]'
      ) as HTMLInputElement;

      expect(thumb).toHaveAttribute('role', 'slider');
      expect(thumb).toHaveAttribute('aria-valuemin', '10');
      expect(thumb).toHaveAttribute('aria-valuemax', '60');
      expect(thumb).toHaveAttribute('aria-valuenow', '30');
      expect(input).not.toBeNull();
      expect(input).toHaveAttribute('type', 'hidden');
      expect(input).toHaveAttribute('name', 'volume');
      expect(input.value).toBe('30');
    });
  });

  describe('ref, className and style', () => {
    it('forwards the ref to the wrapper', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(<Slider ref={ref} defaultValue={0} />);

      expect(ref.current).toBe(container.firstElementChild);
    });

    it('passes className and style through to the wrapper', () => {
      const { container } = render(
        <Slider className='custom-slider' style={{ marginTop: 12 }} />
      );
      const wrapper = container.firstElementChild as HTMLElement;

      expect(wrapper).toHaveClass('slider-wrapper', 'custom-slider');
      expect(wrapper).toHaveStyle({ marginTop: '12px', width: '100%' });
    });
  });

  describe('controlled and uncontrolled', () => {
    it('updates an uncontrolled value', () => {
      const { getByRole } = render(<Slider defaultValue={50} />);
      const thumb = getByRole('slider');
      act(() => {
        thumb.focus();
      });

      fireEvent.keyDown(thumb, { key: 'ArrowRight' });

      expect(thumb).toHaveAttribute('aria-valuenow', '51');
    });

    it('keeps a controlled value while still firing onChange', () => {
      const handleChange = vi.fn();
      const { getByRole } = render(
        <Slider value={50} onChange={handleChange} />
      );
      const thumb = getByRole('slider');
      act(() => {
        thumb.focus();
      });

      fireEvent.keyDown(thumb, { key: 'ArrowRight' });

      expect(handleChange).toHaveBeenCalledWith(51);
      expect(thumb).toHaveAttribute('aria-valuenow', '50');
    });
  });
});
