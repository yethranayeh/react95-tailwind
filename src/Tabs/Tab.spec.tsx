// Ported from the inherited styled-components era suite: plain `render`, no
// ThemeProvider and no style rules.
//
// The one addition is the roving tabindex, which belongs to `Tabs`: a standalone
// tab must keep the reference DOM with no `tabindex` at all.

import { fireEvent, render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Tab } from './Tab';
import { Tabs } from './Tabs';

describe('<Tab />', () => {
  describe('prop: children', () => {
    it('should render passed child', () => {
      const child = 'Hey there!';
      const { getByText } = render(<Tab>{child}</Tab>);

      expect(getByText(child)).toBeInTheDocument();
    });
  });

  describe('prop: selected', () => {
    it('should render with correct aria attribute', () => {
      const { getByRole } = render(<Tab selected />);

      expect(getByRole('tab')).toHaveAttribute('aria-selected', 'true');
    });

    it('should render the unselected state when selected is left out', () => {
      const { getByRole } = render(<Tab />);

      expect(getByRole('tab')).toHaveAttribute('aria-selected', 'false');
    });
  });

  describe('prop: onClick', () => {
    it('should be called when a click is triggered', () => {
      const handleClick = vi.fn();
      const { getByRole } = render(<Tab onClick={handleClick} />);

      getByRole('tab').click();

      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('should receive the tab value and the click event', () => {
      const handleClick = vi.fn();
      const value = { id: 'one' };
      const { getByRole } = render(
        <Tab value={value} onClick={handleClick} />
      );

      fireEvent.click(getByRole('tab'));

      expect(handleClick).toHaveBeenCalledTimes(1);
      expect(handleClick.mock.calls[0][0]).toBe(value);
      expect(handleClick.mock.calls[0][1]).toMatchObject({ type: 'click' });
    });

    it('should not be called when the tab is disabled', () => {
      const handleClick = vi.fn();
      const { getByRole } = render(<Tab disabled onClick={handleClick} />);
      const tab = getByRole('tab');

      fireEvent.click(tab);

      expect(tab).toBeDisabled();
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('ref', () => {
    it('should reach the button', () => {
      const ref = createRef<HTMLButtonElement>();
      const { getByRole } = render(<Tab ref={ref}>Zero</Tab>);

      expect(ref.current).toBe(getByRole('tab'));
    });
  });

  describe('outside a Tabs', () => {
    it('has no id, aria-controls or tabindex attribute', () => {
      const { getByRole } = render(<Tab>Zero</Tab>);
      const tab = getByRole('tab');

      expect(tab).not.toHaveAttribute('id');
      expect(tab).not.toHaveAttribute('aria-controls');
      expect(tab).not.toHaveAttribute('tabindex');
    });

    it('gets all three once it is inside a Tabs', () => {
      const { getByRole } = render(
        <Tabs id='store' value={0}>
          <Tab value={0}>Zero</Tab>
        </Tabs>
      );
      const tab = getByRole('tab');

      expect(tab).toHaveAttribute('id', 'store-tab-0');
      expect(tab).toHaveAttribute('aria-controls', 'store-panel-0');
      expect(tab).toHaveAttribute('tabindex', '0');
    });
  });
});
