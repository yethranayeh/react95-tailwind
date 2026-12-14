import React from 'react';
import type { Theme } from '../../src/types';

export function ThemeButton({
  active,
  onChoose,
  theme
}: {
  active: boolean;
  onChoose: (themeName: string) => void;
  theme: Theme;
}) {
  return (
    <button
      type='button'
      aria-pressed={active}
      onClick={() => onChoose(theme.name)}
      style={{
        fontFamily: 'inherit',
        backgroundColor: active ? theme.materialText : theme.material,
        color: active ? theme.material : theme.materialText,
        borderTop: `2px solid ${active ? theme.borderDarkest : theme.borderLightest}`,
        borderLeft: `2px solid ${active ? theme.borderDarkest : theme.borderLightest}`,
        borderRight: `2px solid ${active ? theme.borderLightest : theme.borderDarkest}`,
        borderBottom: `2px solid ${active ? theme.borderLightest : theme.borderDarkest}`,
        outline: active ? `2px solid ${theme.focusSecondary}` : 'none'
      }}
    >
      {theme.name}
    </button>
  );
}
