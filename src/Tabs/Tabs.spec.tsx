// Ported from the inherited styled-components era suite: plain `render`, no
// ThemeProvider and no style rules.
//
// The reference has no keyboard model (`// TODO keyboard controls`). The port's
// is a roving tabindex owned by the list, arrows/Home/End over the enabled tabs
// with manual activation through the tab's own `.click()`, and tab/panel ids
// generated from the list's `id`. Most of this file tests that model, so each
// test says which tab the tab stop starts on.

import { act, fireEvent, render } from '@testing-library/react';
import React, { useState } from 'react';

import { Tab } from './Tab';
import { TabBody } from './TabBody';
import { Tabs } from './Tabs';

/** The `tabindex` attribute of each tab; null when the tab has none. */
const tabIndexes = (tabs: HTMLElement[]) =>
  tabs.map((tab) => tab.getAttribute('tabindex'));

/** `element.focus()` moves the list's roving state, so it runs in `act`. */
const focus = (element: HTMLElement) => {
  act(() => {
    element.focus();
  });
};

/** Every tab's `id` and its `aria-controls`, in DOM order, as a lookup. */
const links = (container: HTMLElement) =>
  new Map(
    Array.from(container.querySelectorAll<HTMLElement>('[role="tab"]')).map(
      (tab) => [tab.id, tab.getAttribute('aria-controls')]
    )
  );

/** The tab ids in DOM order, which the row reorder changes. */
const domOrder = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[role="tab"]')).map(
    (tab) => tab.id
  );

describe('<Tabs />', () => {
  describe('prop: children', () => {
    it('should accept a null child', () => {
      const { getAllByRole } = render(
        <Tabs value={0}>
          {null}
          <Tab />
        </Tabs>
      );

      expect(getAllByRole('tab').length).toBe(1);
    });
  });

  describe('prop: value', () => {
    it('should pass selected prop to children', () => {
      const { getAllByRole } = render(
        <Tabs value={1}>
          <Tab value={0} />
          <Tab value={1} />
        </Tabs>
      );
      const tabElements = getAllByRole('tab');

      expect(tabElements[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabElements[1]).toHaveAttribute('aria-selected', 'true');
    });

    it('should accept any value as selected tab value', () => {
      const tab0 = {};
      const tab1 = {};
      expect(tab0).not.toBe(tab1);

      const { getAllByRole } = render(
        <Tabs value={tab0}>
          <Tab value={tab0} />
          <Tab value={tab1} />
        </Tabs>
      );
      const tabElements = getAllByRole('tab');

      expect(tabElements[0]).toHaveAttribute('aria-selected', 'true');
      expect(tabElements[1]).toHaveAttribute('aria-selected', 'false');
    });
  });

  describe('prop: onChange', () => {
    it('should call onChange when clicking', () => {
      const handleChange = vi.fn();
      const { getAllByRole } = render(
        <Tabs value={0} onChange={handleChange}>
          <Tab value={0} />
          <Tab value={1} />
        </Tabs>
      );

      fireEvent.click(getAllByRole('tab')[1]);

      expect(handleChange).toBeCalledTimes(1);
      expect(handleChange.mock.calls[0][0]).toBe(1);
    });

    it('should not call onChange when a disabled tab is clicked', () => {
      const handleChange = vi.fn();
      const { getAllByRole } = render(
        <Tabs value={0} onChange={handleChange}>
          <Tab value={0} />
          <Tab value={1} disabled />
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      fireEvent.click(tabs[1]);

      expect(handleChange).not.toHaveBeenCalled();
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('prop: rows', () => {
    it('should render specified number of rows', () => {
      const { getAllByTestId } = render(
        <Tabs value={1} rows={4}>
          <Tab value={0} />
          <Tab value={1} />
          <Tab value={3} />

          <Tab value={4} />
          <Tab value={5} />

          <Tab value={6} />
          <Tab value={7} />

          <Tab value={8} />
          <Tab value={9} />
        </Tabs>
      );
      const rowElements = getAllByTestId('tab-row');

      expect(rowElements.length).toBe(4);
    });

    it('row containing currently selected tab should be at the bottom (last row)', () => {
      const { container, getAllByTestId } = render(
        <Tabs value={4} rows={3}>
          <Tab value={0} />
          <Tab value={1} />
          <Tab value={3} />

          <Tab value={4} />
          <Tab value={5} />
          <Tab value={6} />

          <Tab value={7} />
          <Tab value={8} />
          <Tab value={9} />
        </Tabs>
      );
      const rowElements = getAllByTestId('tab-row');
      const selectedTab = container.querySelector('[aria-selected="true"]');

      expect(rowElements[rowElements.length - 1].contains(selectedTab)).toBe(
        true
      );
    });
  });

  describe('roving tabindex', () => {
    it('keeps exactly one enabled tab in the tab order and leaves a disabled tab without the attribute', () => {
      const { getAllByRole } = render(
        <Tabs value={1}>
          <Tab value={0}>Zero</Tab>
          <Tab value={1}>One</Tab>
          <Tab value={2} disabled>
            Two
          </Tab>
          <Tab value={3}>Three</Tab>
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      expect(tabIndexes(tabs)).toEqual(['-1', '0', null, '-1']);
      expect(tabs[2]).not.toHaveAttribute('tabindex');
    });

    it('moves the tab stop to a tab selected from the outside, without moving focus', () => {
      const { getAllByRole, rerender } = render(
        <Tabs value={0}>
          <Tab value={0}>Zero</Tab>
          <Tab value={1}>One</Tab>
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      focus(tabs[0]);
      expect(tabs[0]).toHaveFocus();

      rerender(
        <Tabs value={1}>
          <Tab value={0}>Zero</Tab>
          <Tab value={1}>One</Tab>
        </Tabs>
      );

      expect(tabIndexes(tabs)).toEqual(['-1', '0']);
      // The effect only moves the roving state; the browser keeps its focus.
      expect(tabs[0]).toHaveFocus();
    });
  });

  describe('keyboard: arrows', () => {
    const renderTabs = () =>
      render(
        <Tabs value={0}>
          <Tab value={0}>Zero</Tab>
          <Tab value={1} disabled>
            One
          </Tab>
          <Tab value={2}>Two</Tab>
          <Tab value={3}>Three</Tab>
        </Tabs>
      );

    it('moves to the next enabled tab with ArrowRight, skipping disabled ones and wrapping at the end', () => {
      const { getAllByRole } = renderTabs();
      const tabs = getAllByRole('tab');

      // The selected tab is the tab stop before any key is pressed.
      expect(tabIndexes(tabs)).toEqual(['0', null, '-1', '-1']);

      focus(tabs[0]);
      fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
      expect(tabs[2]).toHaveFocus();
      expect(tabIndexes(tabs)).toEqual(['-1', null, '0', '-1']);

      fireEvent.keyDown(tabs[2], { key: 'ArrowRight' });
      expect(tabs[3]).toHaveFocus();

      // From the last enabled tab the arrow wraps to the first.
      fireEvent.keyDown(tabs[3], { key: 'ArrowRight' });
      expect(tabs[0]).toHaveFocus();
      expect(tabIndexes(tabs)).toEqual(['0', null, '-1', '-1']);
    });

    it('moves to the previous enabled tab with ArrowLeft, wrapping at the start', () => {
      const { getAllByRole } = renderTabs();
      const tabs = getAllByRole('tab');

      focus(tabs[3]);
      fireEvent.keyDown(tabs[3], { key: 'ArrowLeft' });
      expect(tabs[2]).toHaveFocus();

      // The disabled tab is skipped on the way back too.
      fireEvent.keyDown(tabs[2], { key: 'ArrowLeft' });
      expect(tabs[0]).toHaveFocus();

      fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' });
      expect(tabs[3]).toHaveFocus();
      expect(tabIndexes(tabs)).toEqual(['-1', null, '-1', '0']);
    });

    it('goes to the first enabled tab with Home and the last with End', () => {
      const { getAllByRole } = render(
        <Tabs value={1}>
          <Tab value={0} disabled>
            Zero
          </Tab>
          <Tab value={1}>One</Tab>
          <Tab value={2}>Two</Tab>
          <Tab value={3} disabled>
            Three
          </Tab>
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      fireEvent.keyDown(tabs[1], { key: 'End' });
      expect(tabs[2]).toHaveFocus();
      expect(tabIndexes(tabs)).toEqual([null, '-1', '0', null]);

      fireEvent.keyDown(tabs[2], { key: 'Home' });
      expect(tabs[1]).toHaveFocus();
      expect(tabIndexes(tabs)).toEqual([null, '0', '-1', null]);
    });

    it('does not select anything: moving is manual, only the click selects', () => {
      const handleChange = vi.fn();
      const { getAllByRole } = render(
        <Tabs value={0} onChange={handleChange}>
          <Tab value={0}>Zero</Tab>
          <Tab value={1}>One</Tab>
          <Tab value={2}>Two</Tab>
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
      fireEvent.keyDown(tabs[1], { key: 'ArrowRight' });
      fireEvent.keyDown(tabs[2], { key: 'Home' });
      fireEvent.keyDown(tabs[0], { key: 'End' });

      expect(handleChange).not.toHaveBeenCalled();
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[2]).toHaveAttribute('aria-selected', 'false');
    });
  });

  describe('keyboard: activation', () => {
    it('activates the focused tab with Enter, once, with its value', () => {
      const handleChange = vi.fn();
      const { getAllByRole } = render(
        <Tabs value={0} onChange={handleChange}>
          <Tab value='zero'>Zero</Tab>
          <Tab value='one'>One</Tab>
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
      fireEvent.keyDown(tabs[1], { key: 'Enter' });

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange).toHaveBeenCalledWith(
        'one',
        expect.objectContaining({ type: 'click' })
      );
    });

    it('activates the focused tab with space, once, with its value', () => {
      const handleChange = vi.fn();
      const { getAllByRole } = render(
        <Tabs value={0} onChange={handleChange}>
          <Tab value='zero'>Zero</Tab>
          <Tab value='one'>One</Tab>
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
      fireEvent.keyDown(tabs[1], { key: ' ' });

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange.mock.calls[0][0]).toBe('one');
    });

    it('calls onChange once for a click too', () => {
      const handleChange = vi.fn();
      const { getAllByRole } = render(
        <Tabs value={0} onChange={handleChange}>
          <Tab value={0}>Zero</Tab>
          <Tab value={1}>One</Tab>
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      fireEvent.click(tabs[1]);

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange.mock.calls[0][0]).toBe(1);
    });
  });

  describe('keyboard: the consumer comes first', () => {
    it('cancels the move when the consumer prevents the key', () => {
      const handleKeyDown = vi.fn(
        (event: React.KeyboardEvent<HTMLButtonElement>) => {
          event.preventDefault();
        }
      );
      const { getAllByRole } = render(
        <Tabs value={0} onKeyDown={handleKeyDown}>
          <Tab value={0}>Zero</Tab>
          <Tab value={1}>One</Tab>
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      focus(tabs[0]);
      fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });

      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(handleKeyDown.mock.calls[0][0]).toMatchObject({
        key: 'ArrowRight'
      });
      // The list did not move anywhere: the consumer cancelled the key.
      expect(tabs[0]).toHaveFocus();
      expect(tabIndexes(tabs)).toEqual(['0', '-1']);
    });

    it('still receives every key it does not cancel', () => {
      const handleKeyDown = vi.fn();
      const { getAllByRole } = render(
        <Tabs value={0} onKeyDown={handleKeyDown}>
          <Tab value={0}>Zero</Tab>
          <Tab value={1}>One</Tab>
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });

      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      // The list still handled the key, because nothing was prevented.
      expect(tabs[1]).toHaveFocus();
    });
  });

  describe('focus across a row reorder', () => {
    it('keeps focus on the activated tab when the selected row moves to the bottom', () => {
      const ControlledTabs = () => {
        const [value, setValue] = useState(6);

        return (
          <Tabs id='store' rows={3} value={value} onChange={setValue}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((tabValue) => (
              <Tab key={tabValue} value={tabValue}>
                {String(tabValue)}
              </Tab>
            ))}
          </Tabs>
        );
      };
      const { getAllByTestId } = render(<ControlledTabs />);
      // `value` 6 starts in the bottom row, so activating a tab in row 0 is
      // what moves a row.
      const tab = document.getElementById('store-tab-1') as HTMLButtonElement;

      focus(tab);
      fireEvent.keyDown(tab, { key: 'Enter' });

      expect(tab).toHaveAttribute('aria-selected', 'true');
      expect(document.activeElement).toBe(tab);

      const rows = getAllByTestId('tab-row');
      const selectedTab = document.querySelector('[aria-selected="true"]');
      expect(rows[rows.length - 1].contains(selectedTab)).toBe(true);
    });
  });

  describe('id: the tab and panel links', () => {
    const tabLinks = () =>
      new Map(
        [0, 1, 2, 3, 4, 5, 6, 7, 8].map((index) => [
          `store-tab-${index}`,
          `store-panel-${index}`
        ])
      );

    const renderLinkedTabs = (value: number) => (
      <Tabs id='store' rows={3} value={value}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((tabValue) => (
          <Tab key={tabValue} value={tabValue}>
            {String(tabValue)}
          </Tab>
        ))}
      </Tabs>
    );

    it('links each tab to its panel in the original children order', () => {
      const { container } = render(renderLinkedTabs(0));

      expect(links(container)).toEqual(tabLinks());
    });

    it('keeps the links when a value change reorders the rows', () => {
      const { container, rerender } = render(renderLinkedTabs(0));
      const before = domOrder(container);

      rerender(renderLinkedTabs(4));

      // The rows did move: the selected row is spliced to the bottom, so the
      // DOM order changes while each tab keeps its own id and panel link.
      expect(domOrder(container)).not.toEqual(before);
      expect(domOrder(container)).toEqual([
        'store-tab-0',
        'store-tab-1',
        'store-tab-2',
        'store-tab-6',
        'store-tab-7',
        'store-tab-8',
        'store-tab-3',
        'store-tab-4',
        'store-tab-5'
      ]);
      expect(links(container)).toEqual(tabLinks());
    });

    it('lets a consumer id and aria-controls win', () => {
      const { getAllByRole } = render(
        <Tabs id='store' value={0}>
          <Tab value={0} id='custom-tab' aria-controls='custom-panel'>
            Zero
          </Tab>
          <Tab value={1}>One</Tab>
        </Tabs>
      );
      const tabs = getAllByRole('tab');

      expect(tabs[0]).toHaveAttribute('id', 'custom-tab');
      expect(tabs[0]).toHaveAttribute('aria-controls', 'custom-panel');
      expect(tabs[1]).toHaveAttribute('id', 'store-tab-1');
      expect(tabs[1]).toHaveAttribute('aria-controls', 'store-panel-1');
    });
  });

  describe('composition: a separate TabBody', () => {
    it('lets a sibling panel be linked through the generated ids', () => {
      const { getAllByRole, getByRole } = render(
        <>
          <Tabs id='store' value={1}>
            <Tab value={0}>Zero</Tab>
            <Tab value={1}>One</Tab>
            <Tab value={2}>Two</Tab>
          </Tabs>
          <TabBody id='store-panel-1' aria-labelledby='store-tab-1'>
            The first panel
          </TabBody>
        </>
      );
      const tabs = getAllByRole('tab');
      const panel = getByRole('tabpanel');

      expect(tabs[1]).toHaveAttribute('id', 'store-tab-1');
      expect(tabs[1]).toHaveAttribute('aria-controls', 'store-panel-1');
      expect(panel).toHaveAttribute('id', 'store-panel-1');
      expect(panel).toHaveAttribute('aria-labelledby', 'store-tab-1');
    });
  });
});
