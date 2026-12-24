import React, { useState } from 'react';
import { Button } from '../Button';
import { Window } from '../Window';
import { WindowContent } from '../Window/WindowContent';
import { WindowHeader } from '../Window/WindowHeader';
import { MessageBox } from './MessageBox';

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

const warningIcon = (
  <span role='img' aria-label='Warning'>
    ⚠️
  </span>
);

export default {
  title: 'Environment/MessageBox',
  component: MessageBox,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  const [open, setOpen] = useState(true);

  return (
    <>
      <Button onClick={() => setOpen(true)} disabled={open}>
        Open message box
      </Button>
      {open && (
        <MessageBox
          title='Warning'
          icon={warningIcon}
          buttons={[
            { label: 'OK', default: true, onClick: () => setOpen(false) },
            { label: 'Cancel', onClick: () => setOpen(false) }
          ]}
          onCancel={() => setOpen(false)}
        >
          <p>Are you sure you want to continue?</p>
          <p>This action cannot be undone.</p>
        </MessageBox>
      )}
    </>
  );
}

Default.story = {
  name: 'default'
};

const windowStyle: React.CSSProperties = { width: 480, minHeight: 320 };

export function InWindow() {
  const [open, setOpen] = useState(true);

  return (
    <Window style={windowStyle}>
      <WindowHeader>
        <span>messagebox.exe</span>
      </WindowHeader>
      <WindowContent>
        <p>This window stays usable around the message box.</p>
        <Button onClick={() => setOpen(true)} disabled={open}>
          Open message box
        </Button>
      </WindowContent>
      {open && (
        <MessageBox
          title='Confirm'
          placement='window'
          icon={warningIcon}
          buttons={[
            { label: 'Yes', default: true, onClick: () => setOpen(false) },
            { label: 'No', onClick: () => setOpen(false) }
          ]}
          onCancel={() => setOpen(false)}
        >
          <p>Save changes to this window before closing?</p>
          <p>Any unsaved work will be lost.</p>
        </MessageBox>
      )}
    </Window>
  );
}

InWindow.story = {
  name: 'in window'
};
