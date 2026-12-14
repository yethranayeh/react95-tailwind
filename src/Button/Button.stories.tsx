import React from 'react';
import { Button } from './Button';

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
    `}</style>
    {children}
  </div>
);

export default {
  title: 'Controls/Button',
  component: Button,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return (
    <div id='default-buttons'>
      <Button>Default</Button>
      <br />
      <Button primary>Primary</Button>
      <br />
      <Button disabled>Disabled</Button>
      <br />
      <Button active>Active</Button>
      <br />
      <Button square>
        <span role='img' aria-label='recycle'>
          ♻︎
        </span>
      </Button>
      <br />
      <Button fullWidth>Full width</Button>
      <br />
      <Button size='sm'>Size small</Button>
      <Button size='lg'>Size large</Button>
    </div>
  );
}

Default.story = {
  name: 'default'
};

export function Raised() {
  return (
    <div id='default-buttons'>
      <Button variant='raised'>Default</Button>
      <br />
      <Button variant='raised' primary>
        Primary
      </Button>
      <br />
      <Button variant='raised' disabled>
        Disabled
      </Button>
      <br />
      <Button variant='raised' active>
        Active
      </Button>
      <br />
      <Button variant='raised' square>
        <span role='img' aria-label='recycle'>
          ♻︎
        </span>
      </Button>
      <br />
      <Button variant='raised' fullWidth>
        Full width
      </Button>
      <br />
      <Button variant='raised' size='sm'>
        Size small
      </Button>
      <Button variant='raised' size='lg'>
        Size large
      </Button>
    </div>
  );
}

Raised.story = {
  name: 'raised'
};
