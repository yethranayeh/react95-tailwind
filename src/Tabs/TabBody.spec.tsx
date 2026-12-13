// Ported from the inherited styled-components era suite: plain `render`, no
// ThemeProvider and no style rules.
//
// The reference is `styled.div` with no role; the port defaults `role` to
// `tabpanel` and forwards `id` and `aria-labelledby` so a panel can be linked to
// the generated tab ids. That is what the additions below cover.

import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { TabBody } from './TabBody';

describe('<TabBody />', () => {
  describe('prop: children', () => {
    it('should render passed child', () => {
      const child = 'Hey there!';
      const { getByText } = render(<TabBody>{child}</TabBody>);

      expect(getByText(child)).toBeInTheDocument();
    });
  });

  describe('prop: role', () => {
    it('should default to tabpanel', () => {
      const { getByRole } = render(<TabBody>Panel</TabBody>);

      expect(getByRole('tabpanel')).toHaveAttribute('role', 'tabpanel');
    });

    it('should let a consumer role win', () => {
      const { getByRole, queryByRole } = render(
        <TabBody role='region'>Panel</TabBody>
      );

      expect(getByRole('region')).toHaveAttribute('role', 'region');
      expect(queryByRole('tabpanel')).not.toBeInTheDocument();
    });
  });

  describe('id and aria-labelledby', () => {
    it('should forward both', () => {
      const { getByRole } = render(
        <TabBody id='store-panel-1' aria-labelledby='store-tab-1'>
          Panel
        </TabBody>
      );
      const panel = getByRole('tabpanel');

      expect(panel).toHaveAttribute('id', 'store-panel-1');
      expect(panel).toHaveAttribute('aria-labelledby', 'store-tab-1');
    });
  });

  describe('ref', () => {
    it('should reach the div', () => {
      const ref = createRef<HTMLDivElement>();
      const { getByRole } = render(<TabBody ref={ref}>Panel</TabBody>);

      expect(ref.current).toBe(getByRole('tabpanel'));
    });
  });
});
