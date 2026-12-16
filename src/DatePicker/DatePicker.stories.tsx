/* eslint-disable camelcase, react/jsx-pascal-case */
import React from 'react';
import { DatePicker__UNSTABLE } from './DatePicker';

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
  title: 'DatePicker__UNSTABLE',
  component: DatePicker__UNSTABLE,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  return <DatePicker__UNSTABLE onAccept={date => console.log(date)} />;
}

Default.story = {
  name: 'default'
};
