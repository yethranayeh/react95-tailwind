import React from 'react';
import { MenuList, MenuListItem } from './MenuList';

// The old decorator's wrapper, kept as inline style props instead of a styled
// wrapper; its `& > * { margin-right: 1rem }` rule is the `gap` below
const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      padding: '5rem',
      background: 'var(--t-desktop-background)',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem'
    }}
  >
    {children}
  </div>
);

// Handle is not ported yet, so this stands in for its vertical drag bar
const handleStyle: React.CSSProperties = {
  display: 'inline-block',
  flexShrink: 0,
  width: 4,
  height: 38,
  background: 'var(--t-border-dark)'
};

// Separator is not ported yet, so this stands in for its horizontal rule
const separatorStyle: React.CSSProperties = {
  height: 1,
  margin: '2px 0',
  background: 'var(--t-border-dark)'
};

export default {
  title: 'Controls/MenuList',
  component: MenuList,
  subcomponents: { MenuListItem },
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <>
      <MenuList>
        <MenuListItem primary>Photos</MenuListItem>
        <MenuListItem>
          <a href='https://expensive.toys' target='_blank' rel='noreferrer'>
            Link
          </a>
        </MenuListItem>
        <MenuListItem disabled>Other</MenuListItem>
      </MenuList>
      <MenuList inline>
        <MenuListItem square disabled>
          <span role='img' aria-label='🌿'>
            🌿
          </span>
        </MenuListItem>
        <span style={handleStyle} />
        <MenuListItem>Tackle</MenuListItem>
        <MenuListItem>Growl</MenuListItem>
        <MenuListItem disabled>Razor Leaf</MenuListItem>
      </MenuList>
      <MenuList>
        <MenuListItem primary size='sm'>
          View
        </MenuListItem>
        <div style={separatorStyle} />
        <MenuListItem size='sm'>Paste</MenuListItem>
        <MenuListItem size='sm'>Paste Shortcut</MenuListItem>
        <MenuListItem size='sm'>Undo Copy</MenuListItem>
        <div style={separatorStyle} />
        <MenuListItem size='sm'>Properties</MenuListItem>
      </MenuList>
      <MenuList>
        <MenuListItem square>
          <span role='img' aria-label='😎'>
            😎
          </span>
        </MenuListItem>
        <MenuListItem square>
          <span role='img' aria-label='🤖'>
            🤖
          </span>
        </MenuListItem>
        <MenuListItem square>
          <span role='img' aria-label='🎁'>
            🎁
          </span>
        </MenuListItem>
      </MenuList>
    </>
  );
}

Default.story = {
  name: 'default'
};
