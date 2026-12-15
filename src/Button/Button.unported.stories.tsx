// Not discovered by Storybook: Flat needs ScrollView (R95-14); Thin needs ScrollView (R95-14) and Separator (R95-11). Restore them to Button.stories.tsx when those land.
import React, { useState } from 'react';
import { Button } from './Button';
import { MenuList, MenuListItem } from '../MenuList';
import { ScrollView } from '../ScrollView';
import { Separator } from '../Separator';
import { Toolbar } from '../Toolbar';
import { Window, WindowContent, WindowHeader } from '../Window';

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      padding: '5rem',
      background: 'var(--t-material)'
    }}
  >
    <style>{`
      #default-buttons button {
        margin-bottom: 1rem;
        margin-right: 1rem;
      }
      #cutout {
        background: var(--t-canvas);
        padding: 1rem;
        width: 300px;
      }
    `}</style>
    {children}
  </div>
);

export default {
  title: 'Controls/Button (unported)',
  component: Button,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Flat() {
  return (
    <Window>
      <WindowContent>
        <ScrollView id='cutout'>
          <p style={{ lineHeight: 1.3 }}>
            When you want to use Buttons on a light background (like scrollable
            content), just use the flat variant:
          </p>
          <div
            style={{
              marginTop: '1.5rem'
            }}
          >
            <Toolbar>
              <Button variant='flat' primary style={{ marginRight: '0.5rem' }}>
                Primary
              </Button>
              <Button variant='flat' style={{ marginRight: '0.5rem' }}>
                Regular
              </Button>
              <Button variant='flat' disabled>
                Disabled
              </Button>
            </Toolbar>
          </div>
        </ScrollView>
      </WindowContent>
    </Window>
  );
}

Flat.story = {
  name: 'flat'
};

const imageSrc =
  'https://image.freepik.com/foto-gratuito/la-frutta-fresca-del-kiwi-tagliata-a-meta-con-la-decorazione-completa-del-pezzo-e-bella-sulla-tavola-di-legno_47436-1.jpg';
export function Thin() {
  const [open, setOpen] = useState(false);

  return (
    <Window style={{ maxWidth: '250px' }}>
      <WindowHeader>
        <span role='img' aria-label='Kiwi'>
          🥝
        </span>
        Kiwi.app
      </WindowHeader>
      <Toolbar noPadding>
        <Button variant='thin' disabled>
          Upload
        </Button>
        <Button variant='thin' disabled>
          Save
        </Button>
        <div
          style={{
            position: 'relative',
            display: 'inline-block',
            alignSelf: 'left'
          }}
        >
          <Button
            variant='thin'
            onClick={() => setOpen(!open)}
            size='sm'
            active={open}
          >
            Share
          </Button>
          {open && (
            <MenuList
              style={{
                position: 'absolute',
                right: '0',
                top: '100%',
                zIndex: '9999'
              }}
              onClick={() => setOpen(false)}
            >
              <MenuListItem size='sm'>Copy link</MenuListItem>
              <Separator />
              <MenuListItem size='sm'>Facebook</MenuListItem>
              <MenuListItem size='sm'>Twitter</MenuListItem>
              <MenuListItem size='sm'>Instagram</MenuListItem>
              <Separator />
              <MenuListItem size='sm' disabled>
                MySpace
              </MenuListItem>
            </MenuList>
          )}
        </div>
      </Toolbar>
      <WindowContent style={{ padding: '0.25rem' }}>
        <ScrollView>
          <img
            style={{ width: '100%', height: '1uto', display: 'block' }}
            src={imageSrc}
            alt='kiwi'
          />
        </ScrollView>
      </WindowContent>
    </Window>
  );
}

Thin.story = {
  name: 'thin'
};
