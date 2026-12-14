import React from 'react';
import { MenuList, MenuListItem } from '../MenuList';
import { Separator } from './Separator';

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      padding: '5rem',
      background: 'var(--t-desktop-background)'
    }}
  >
    {children}
  </div>
);

export default {
  title: 'Layout/Separator',
  component: Separator,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <>
      <MenuList>
        <MenuListItem>Item 1</MenuListItem>
        <Separator />
        <MenuListItem>Item 2</MenuListItem>
        <Separator />
        <MenuListItem>Item 3</MenuListItem>
      </MenuList>
      <MenuList inline style={{ margin: 30 }}>
        <MenuListItem>Item 1</MenuListItem>
        <Separator orientation='vertical' size='43px' />
        <MenuListItem>Item 2</MenuListItem>
        <Separator orientation='vertical' size='43px' />
        <MenuListItem>Item 3</MenuListItem>
      </MenuList>
    </>
  );
}

Default.story = {
  name: 'default'
};
