import React from 'react';
import { addons, types } from 'storybook/manager-api';

import { THEMES_ADDON_ID, THEMES_PANEL_ID } from './constants';
import { ThemeList } from './ThemeList';

addons.register(THEMES_ADDON_ID, () => {
  addons.add(THEMES_PANEL_ID, {
    type: types.PANEL,
    title: 'Themes',
    render: ({ active }) => (active ? <ThemeList /> : null)
  });
});
