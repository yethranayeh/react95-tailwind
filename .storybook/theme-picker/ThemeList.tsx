import React from 'react';
import { useGlobals } from 'storybook/manager-api';

import { themes } from '../../src/TailwindTheme/themes';
import { THEMES_ADDON_ID } from './constants';
import { ThemeButton } from './ThemeButton';

const {
  original,
  rainyDay,
  vaporTeal,
  theSixtiesUSA,
  olive,
  tokyoDark,
  rose,
  plum,
  matrix,
  travel,
  ...otherThemes
} = themes;

const themeList = [
  original,
  rainyDay,
  vaporTeal,
  theSixtiesUSA,
  olive,
  tokyoDark,
  rose,
  plum,
  matrix,
  travel,
  ...Object.values(otherThemes)
];

export function ThemeList() {
  const [globals, updateGlobals] = useGlobals();
  const themeName =
    typeof globals.theme === 'string' ? globals.theme : 'original';

  return (
    <div
      key={THEMES_ADDON_ID}
      style={{
        display: 'grid',
        padding: '1em',
        gap: '1em',
        gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
        gridTemplateRows: 'repeat(auto-fill, 40px)',
        backgroundColor: themes.original.material
      }}
    >
      {themeList.map(theme => (
        <ThemeButton
          active={themeName === theme.name}
          key={theme.name}
          onChoose={name => updateGlobals({ theme: name })}
          theme={theme}
        />
      ))}
    </div>
  );
}
