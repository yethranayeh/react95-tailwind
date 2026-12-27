import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const REQUIRED_ARTIFACTS = [
  'dist/index.mjs',
  'dist/index.cjs',
  'dist/index.css',
  'dist/index.d.ts',
  'dist/global.css.d.ts'
];

const EMBEDDED_RUNTIME_MARKERS = [
  'react-jsx-runtime.production',
  'react-jsx-runtime.development'
];

const SUPPORTED_VALUES = [
  'Anchor',
  'AppBar',
  'Avatar',
  'Bar',
  'Button',
  'Checkbox',
  'ColorInput',
  'Counter',
  'Cutout',
  'DatePicker__UNSTABLE',
  'Desktop',
  'Divider',
  'Fieldset',
  'Flex',
  'Frame',
  'GroupBox',
  'Handle',
  'Hourglass',
  'List',
  'ListItem',
  'MenuList',
  'MenuListItem',
  'MessageBox',
  'Monitor',
  'NumberInput',
  'Panel',
  'Progress',
  'ProgressBar',
  'Radio',
  'ScrollView',
  'Select',
  'SelectNative',
  'Separator',
  'Slider',
  'StyledButton',
  'TABLE_DENSE_ROW_HEIGHT',
  'Tab',
  'TabBody',
  'TabFrame',
  'Table',
  'TableBody',
  'TableDataCell',
  'TableHead',
  'TableHeadCell',
  'TableRow',
  'Tabs',
  'TextField',
  'TextInput',
  'ThemeProvider',
  'Toolbar',
  'Tooltip',
  'Tree',
  'TreeView',
  'VisuallyHidden',
  'Window',
  'WindowContent',
  'WindowHeader',
  'createInsetSurface',
  'createScrollbars',
  'frameVariants',
  'styleReset',
  'useTheme'
];

const CSS_NEEDLES = [
  '[data-theme=original]',
  '[data-theme=aiee]',
  '--t-canvas:',
  '--color-canvas:',
  '@font-face',
  'border-window',
  '--space-4:'
];

const CSS_MIN_LENGTH = 10000;
const CSS_MIN_THEME_SELECTORS = 59;

// Written into the temporary fixture. Kept as a string so the check owns the
// fixture end to end and does not depend on files in the repository.
const RENDER_SCRIPT = `import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToString } from 'react-dom/server';

function assert(condition, message) {
  if (!condition) {
    console.error('Error: ' + message);
    process.exit(1);
  }
}

assert(
  React.version.startsWith('19.'),
  'expected React 19 in the fixture, got ' + React.version
);
console.log('React ' + React.version);

const require = createRequire(import.meta.url);

function renderEntry(entry, lib) {
  const { Frame, Button } = lib;

  assert(
    Frame && (typeof Frame === 'function' || typeof Frame === 'object'),
    entry + ': Frame export is missing'
  );
  assert(
    Button && (typeof Button === 'function' || typeof Button === 'object'),
    entry + ': Button export is missing'
  );

  const html = renderToString(
    React.createElement(
      Frame,
      { variant: 'window' },
      React.createElement(Button, null, 'OK')
    )
  );

  for (const needle of ['OK', 'border-window', 'button-bevel-raised']) {
    assert(
      html.includes(needle),
      entry + ': rendered HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Frame and Button');

  const { Window, WindowHeader, WindowContent } = lib;

  for (const [name, component] of [
    ['Window', Window],
    ['WindowHeader', WindowHeader],
    ['WindowContent', WindowContent]
  ]) {
    assert(
      component && (typeof component === 'function' || typeof component === 'object'),
      entry + ': ' + name + ' export is missing'
    );
  }

  const windowHtml = renderToString(
    React.createElement(
      Window,
      null,
      React.createElement(WindowHeader, null, 'store.exe'),
      React.createElement(WindowContent, null, 'Content')
    )
  );

  for (const needle of ['store.exe', 'border-window', 'p-[16px]']) {
    assert(
      windowHtml.includes(needle),
      entry + ': rendered Window HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Window, WindowHeader and WindowContent');

  const { GroupBox, TextInput } = lib;

  for (const [name, component] of [
    ['GroupBox', GroupBox],
    ['TextInput', TextInput]
  ]) {
    assert(
      component && (typeof component === 'function' || typeof component === 'object'),
      entry + ': ' + name + ' export is missing'
    );
  }

  const textInputHtml = renderToString(
    React.createElement(TextInput, { defaultValue: 'form family', placeholder: 'type' })
  );

  for (const needle of [
    'data-testid="variant-default"',
    'inset-surface',
    'form family'
  ]) {
    assert(
      textInputHtml.includes(needle),
      entry + ': rendered TextInput HTML is missing ' + needle
    );
  }

  const groupBoxHtml = renderToString(
    React.createElement(GroupBox, { label: 'Sound' }, 'Body')
  );

  for (const needle of [
    '<legend',
    'Sound',
    'border-border-lightest',
    'aria-disabled="false"'
  ]) {
    assert(
      groupBoxHtml.includes(needle),
      entry + ': rendered GroupBox HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered GroupBox and TextInput');

  const { Checkbox, Radio } = lib;

  for (const [name, component] of [
    ['Checkbox', Checkbox],
    ['Radio', Radio]
  ]) {
    assert(
      component && (typeof component === 'function' || typeof component === 'object'),
      entry + ': ' + name + ' export is missing'
    );
  }

  const radioHtml = renderToString(
    React.createElement(Radio, {
      checked: true,
      label: 'Pear',
      name: 'fruits',
      onChange: () => {},
      value: 'Pear'
    })
  );

  for (const needle of [
    'role="presentation"',
    'type="radio"',
    'data-testid="checkmarkIcon"',
    'switch-input',
    'inset-surface'
  ]) {
    assert(
      radioHtml.includes(needle),
      entry + ': rendered Radio HTML is missing ' + needle
    );
  }

  const checkboxHtml = renderToString(
    React.createElement(Checkbox, {
      checked: true,
      label: 'Extra cheese',
      onChange: () => {},
      value: 'cheese'
    })
  );

  for (const needle of [
    'role="presentation"',
    'type="checkbox"',
    'data-testid="checkmarkIcon"',
    'switch-input',
    'inset-surface'
  ]) {
    assert(
      checkboxHtml.includes(needle),
      entry + ': rendered Checkbox HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Radio and Checkbox');

  const { MenuList, MenuListItem } = lib;

  for (const [name, component] of [
    ['MenuList', MenuList],
    ['MenuListItem', MenuListItem]
  ]) {
    assert(
      component && (typeof component === 'function' || typeof component === 'object'),
      entry + ': ' + name + ' export is missing'
    );
  }

  const menuHtml = renderToString(
    React.createElement(
      MenuList,
      null,
      React.createElement(MenuListItem, { primary: true }, 'Photos'),
      React.createElement(MenuListItem, { disabled: true }, 'Other')
    )
  );

  for (const needle of [
    'role="menu"',
    'role="menuitem"',
    'border-window',
    'menu-list-item',
    'aria-disabled="true"',
    'tabindex="-1"'
  ]) {
    assert(
      menuHtml.includes(needle),
      entry + ': rendered MenuList HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered MenuList and MenuListItem');

  const { Select, SelectNative } = lib;

  for (const [name, component] of [
    ['Select', Select],
    ['SelectNative', SelectNative]
  ]) {
    assert(
      component && (typeof component === 'function' || typeof component === 'object'),
      entry + ': ' + name + ' export is missing'
    );
  }

  const selectOptions = [
    { label: 'Ten', value: 'ten' },
    { label: 'Twenty', value: 'twenty' }
  ];

  const selectHtml = renderToString(
    React.createElement(Select, {
      'aria-label': 'Numbers',
      defaultValue: 'twenty',
      onChange: () => {},
      options: selectOptions
    })
  );

  for (const needle of [
    'type="hidden"',
    'value="twenty"',
    'role="button"',
    'aria-haspopup="listbox"',
    'aria-expanded="false"',
    'data-testid="select-button"'
  ]) {
    assert(
      selectHtml.includes(needle),
      entry + ': rendered Select HTML is missing ' + needle
    );
  }

  const selectNativeHtml = renderToString(
    React.createElement(SelectNative, {
      'aria-label': 'Numbers',
      defaultValue: 'twenty',
      onChange: () => {},
      options: selectOptions
    })
  );

  for (const needle of ['<select', 'twenty']) {
    assert(
      selectNativeHtml.includes(needle),
      entry + ': rendered SelectNative HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Select and SelectNative');

  const { Tab, TabBody, TabFrame, Tabs } = lib;

  for (const [name, component] of [
    ['Tab', Tab],
    ['TabBody', TabBody],
    ['TabFrame', TabFrame],
    ['Tabs', Tabs]
  ]) {
    assert(
      component && (typeof component === 'function' || typeof component === 'object'),
      entry + ': ' + name + ' export is missing'
    );
  }

  const tabsHtml = renderToString(
    React.createElement(
      Tabs,
      { id: 'store', value: 'one' },
      React.createElement(Tab, { value: 'one' }, 'One'),
      React.createElement(Tab, { value: 'two' }, 'Two')
    )
  );

  // SSR has no roving tab stop yet: both tabs render tabindex="-1", exactly as
  // MenuList's SSR check pins its own disabled-free -1.
  for (const needle of [
    'role="tablist"',
    'role="tab"',
    'aria-selected="true"',
    'id="store-tab-0"',
    'id="store-tab-1"',
    'aria-controls="store-panel-0"',
    'aria-controls="store-panel-1"',
    'tabindex="-1"'
  ]) {
    assert(
      tabsHtml.includes(needle),
      entry + ': rendered Tabs HTML is missing ' + needle
    );
  }

  const tabBodyHtml = renderToString(
    React.createElement(
      TabBody,
      { 'aria-labelledby': 'store-tab-0', id: 'store-panel-0' },
      'Order details'
    )
  );

  for (const needle of [
    'role="tabpanel"',
    'id="store-panel-0"',
    'aria-labelledby="store-tab-0"',
    'Order details'
  ]) {
    assert(
      tabBodyHtml.includes(needle),
      entry + ': rendered TabBody HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Tabs, Tab and TabBody');

  const tabFrameHtml = renderToString(
    React.createElement(
      TabFrame,
      { scrollbars: 'drawn', 'data-testid': 'tabs-frame' },
      React.createElement(
        Tabs,
        { id: 'store', value: 'one' },
        React.createElement(Tab, { value: 'one' }, 'One'),
        React.createElement(Tab, { value: 'two' }, 'Two')
      ),
      React.createElement(
        TabBody,
        { 'aria-labelledby': 'store-tab-0', id: 'store-panel-0' },
        'Order details'
      )
    )
  );

  for (const needle of [
    'data-testid="tabs-frame"',
    'role="tabpanel"',
    'custom-scrollbar',
    'Order details'
  ]) {
    assert(
      tabFrameHtml.includes(needle),
      entry + ': rendered TabFrame HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered TabFrame');

  const { Flex } = lib;

  assert(
    Flex && (typeof Flex === 'function' || typeof Flex === 'object'),
    entry + ': Flex export is missing'
  );

  const flexHtml = renderToString(
    React.createElement(
      Flex,
      {
        direction: 'column',
        gap: 8,
        padding: '4px 8px',
        grow: true,
        'data-testid': 'flex'
      },
      React.createElement('span', null, 'child')
    )
  );

  for (const needle of [
    'data-testid="flex"',
    'flex-col',
    'flex-1',
    'min-w-0',
    'min-h-0',
    'items-start',
    'content-start',
    'gap:8px',
    'padding:4px 8px',
    'child'
  ]) {
    assert(
      flexHtml.includes(needle),
      entry + ': rendered Flex HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Flex');

  const { VisuallyHidden } = lib;

  assert(
    VisuallyHidden && (typeof VisuallyHidden === 'function' || typeof VisuallyHidden === 'object'),
    entry + ': VisuallyHidden export is missing'
  );

  const visuallyHiddenHtml = renderToString(
    React.createElement(
      VisuallyHidden,
      { as: 'caption', 'data-testid': 'vh' },
      'Visually hidden text'
    )
  );

  for (const needle of [
    'sr-only',
    'data-testid="vh"',
    '<caption',
    'Visually hidden text'
  ]) {
    assert(
      visuallyHiddenHtml.includes(needle),
      entry + ': rendered VisuallyHidden HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered VisuallyHidden');

  const { Tooltip } = lib;

  assert(
    Tooltip && (typeof Tooltip === 'function' || typeof Tooltip === 'object'),
    entry + ': Tooltip export is missing'
  );

  const tooltipHtml = renderToString(
    React.createElement(
      Tooltip,
      { text: 'Order details' },
      React.createElement('span', null, 'Hover me')
    )
  );

  for (const needle of [
    'data-testid="tooltip-wrapper"',
    'data-testid="tooltip"',
    'role="tooltip"',
    'tabindex="0"',
    'aria-describedby="',
    'Order details',
    'Hover me'
  ]) {
    assert(
      tooltipHtml.includes(needle),
      entry + ': rendered Tooltip HTML is missing ' + needle
    );
  }

  const tooltipDescribedBy = tooltipHtml.match(/aria-describedby="([^"]+)"/);
  const tooltipId = tooltipHtml.match(
    /<span[^>]*data-testid="tooltip"[^>]*id="([^"]+)"/
  );
  assert(
    tooltipDescribedBy && tooltipId && tooltipDescribedBy[1] === tooltipId[1],
    entry + ': Tooltip aria-describedby does not name the tip id'
  );

  console.log('PASS ' + entry + ' rendered Tooltip');

  const { Slider } = lib;

  assert(
    Slider && (typeof Slider === 'function' || typeof Slider === 'object'),
    entry + ': Slider export is missing'
  );

  const sliderHtml = renderToString(
    React.createElement(Slider, {
      defaultValue: 30,
      marks: [
        { value: 0, label: '0°C' },
        { value: 100, label: '100°C' },
        { value: 30, label: '30°C' }
      ],
      name: 'heat'
    })
  );

  for (const needle of [
    'role="slider"',
    'aria-valuenow="30"',
    'aria-valuemin="0"',
    'aria-valuemax="100"',
    'aria-valuetext="30°C"',
    'type="hidden"',
    'name="heat"'
  ]) {
    assert(
      sliderHtml.includes(needle),
      entry + ': rendered Slider HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Slider');

  const { TreeView } = lib;

  assert(
    TreeView && (typeof TreeView === 'function' || typeof TreeView === 'object'),
    entry + ': TreeView export is missing'
  );

  const treeViewHtml = renderToString(
    React.createElement(TreeView, {
      defaultExpanded: ['beverages'],
      defaultSelected: 'juice',
      tree: [
        {
          id: 'beverages',
          label: 'Beverages',
          items: [{ id: 'juice', label: 'Juice' }]
        },
        { id: 'dairy', label: 'Dairy' }
      ]
    })
  );

  for (const needle of [
    'role="tree"',
    'role="group"',
    'role="treeitem"',
    'aria-level="1"',
    'aria-level="2"',
    'aria-posinset="1"',
    'aria-setsize="2"',
    'aria-selected="true"',
    'aria-expanded="true"'
  ]) {
    assert(
      treeViewHtml.includes(needle),
      entry + ': rendered TreeView HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered TreeView');

  const { Anchor, AppBar, Avatar, Handle, Hourglass, Monitor, Separator, Toolbar, ScrollView, Table, TableBody, TableDataCell, TableHead, TableHeadCell, TableRow } = lib;

  for (const [name, component] of [
    ['Anchor', Anchor],
    ['AppBar', AppBar],
    ['Avatar', Avatar],
    ['Handle', Handle],
    ['Hourglass', Hourglass],
    ['Monitor', Monitor],
    ['Separator', Separator],
    ['Toolbar', Toolbar],
    ['ScrollView', ScrollView],
    ['Table', Table],
    ['TableBody', TableBody],
    ['TableDataCell', TableDataCell],
    ['TableHead', TableHead],
    ['TableHeadCell', TableHeadCell],
    ['TableRow', TableRow]
  ]) {
    assert(
      component && (typeof component === 'function' || typeof component === 'object'),
      entry + ': ' + name + ' export is missing'
    );
  }

  const anchorHtml = renderToString(
    React.createElement(Anchor, { href: 'https://example.com/docs' }, 'Rex docs')
  );

  for (const needle of ['<a ', 'href="https://example.com/docs"', 'Rex docs']) {
    assert(
      anchorHtml.includes(needle),
      entry + ': rendered Anchor HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Anchor');

  const separatorHtml = renderToString(React.createElement(Separator, null));
  const verticalSeparatorHtml = renderToString(
    React.createElement(Separator, { orientation: 'vertical' })
  );

  for (const needle of ['role="separator"', 'aria-orientation="horizontal"']) {
    assert(
      separatorHtml.includes(needle),
      entry + ': rendered Separator HTML is missing ' + needle
    );
  }

  for (const needle of ['role="separator"', 'aria-orientation="vertical"']) {
    assert(
      verticalSeparatorHtml.includes(needle),
      entry + ': rendered vertical Separator HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Separator');

  const handleHtml = renderToString(
    React.createElement(Handle, { title: 'Drag window' })
  );

  for (const needle of ['aria-hidden="true"', 'title="Drag window"']) {
    assert(
      handleHtml.includes(needle),
      entry + ': rendered Handle HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Handle');

  const avatarHtml = renderToString(
    React.createElement(Avatar, {
      alt: 'User avatar',
      src: 'https://example.com/avatar.png'
    })
  );
  const fallbackAvatarHtml = renderToString(
    React.createElement(Avatar, null, 'RX')
  );

  for (const needle of [
    '<img',
    'alt="User avatar"',
    'src="https://example.com/avatar.png"'
  ]) {
    assert(
      avatarHtml.includes(needle),
      entry + ': rendered Avatar HTML is missing ' + needle
    );
  }

  assert(
    fallbackAvatarHtml.includes('RX'),
    entry + ': rendered Avatar fallback is missing its child text'
  );

  console.log('PASS ' + entry + ' rendered Avatar');

  const monitorHtml = renderToString(
    React.createElement(Monitor, null, 'System ready')
  );

  for (const needle of [
    'data-testid="background"',
    'inset-surface',
    'System ready'
  ]) {
    assert(
      monitorHtml.includes(needle),
      entry + ': rendered Monitor HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Monitor');

  const hourglassHtml = renderToString(
    React.createElement(Hourglass, null)
  );

  for (const needle of [
    'hourglass-image',
    'data:image/gif',
    'data:image/png'
  ]) {
    assert(
      hourglassHtml.includes(needle),
      entry + ': rendered Hourglass HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Hourglass');

  const appBarHtml = renderToString(
    React.createElement(
      AppBar,
      { position: 'absolute' },
      React.createElement(
        Toolbar,
        { 'aria-label': 'Tools', noPadding: true },
        React.createElement('button', null, 'Bold'),
        React.createElement('button', null, 'Italic')
      )
    )
  );

  const scrollViewHtml = renderToString(
    React.createElement(ScrollView, { shadow: true }, 'Scrolling content')
  );

  for (const needle of [
    'inset-surface',
    'inset-surface-shadow',
    'custom-scrollbar',
    'overflow-auto',
    'box-border',
    'Scrolling content'
  ]) {
    assert(
      scrollViewHtml.includes(needle),
      entry + ': rendered ScrollView HTML is missing ' + needle
    );
  }

  const tableHtml = renderToString(
    React.createElement(
      Table,
      null,
      React.createElement(
        TableHead,
        null,
        React.createElement(
          TableRow,
          null,
          React.createElement(TableHeadCell, { sort: 'asc' }, 'Name'),
          React.createElement(TableHeadCell, { disabled: true }, 'Size')
        )
      ),
      React.createElement(
        TableBody,
        null,
        React.createElement(
          TableRow,
          null,
          React.createElement(TableDataCell, null, 'README.TXT')
        )
      )
    )
  );

  for (const needle of [
    '<header',
    'border-raised',
    'bg-material',
    'style="position:absolute"',
    'role="toolbar"',
    'aria-orientation="horizontal"',
    'aria-label="Tools"',
    'p-0',
    'box-content'
  ]) {
    assert(
      appBarHtml.includes(needle),
      entry + ': rendered AppBar HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered AppBar and Toolbar');

  for (const needle of [
    'inset-surface',
    '<table',
    'table-head-cell',
    'aria-sort="ascending"',
    'aria-disabled="true"',
    'table-row-group',
    'px-[8px]'
  ]) {
    assert(
      tableHtml.includes(needle),
      entry + ': rendered Table HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered ScrollView and Table');

  assert(
    lib.TABLE_DENSE_ROW_HEIGHT === 24,
    entry + ': TABLE_DENSE_ROW_HEIGHT is ' + lib.TABLE_DENSE_ROW_HEIGHT
  );

  const denseTableHtml = renderToString(
    React.createElement(
      Table,
      { dense: true, stickyHeader: true, scrollbars: 'native' },
      React.createElement(
        TableHead,
        null,
        React.createElement(
          TableRow,
          null,
          React.createElement(
            TableHeadCell,
            { sort: 'asc', numeric: true },
            'Size'
          ),
          React.createElement(TableHeadCell, null, 'Name')
        )
      ),
      React.createElement(
        TableBody,
        null,
        React.createElement(
          TableRow,
          { selectable: true, selected: true },
          React.createElement(TableDataCell, { numeric: true }, '10'),
          React.createElement(TableDataCell, null, 'README.TXT')
        )
      )
    )
  );

  for (const needle of [
    'table-fixed',
    'sticky',
    'overflow-auto',
    'custom-scrollbar',
    'aria-sort="ascending"',
    'tabular-nums',
    '▲'
  ]) {
    assert(
      denseTableHtml.includes(needle),
      entry + ': rendered dense Table HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered dense Table');

  const { DatePicker__UNSTABLE: DatePicker } = lib;

  assert(
    DatePicker && (typeof DatePicker === 'function' || typeof DatePicker === 'object'),
    entry + ': DatePicker__UNSTABLE export is missing'
  );

  const datePickerHtml = renderToString(
    React.createElement(DatePicker, {
      date: '2026-10-16T00:00:00.000Z',
      onAccept: () => {},
      onCancel: () => {}
    })
  );

  for (const needle of [
    'border-window',
    'role="grid"',
    'October 2026',
    'Date',
    'Cancel',
    'OK'
  ]) {
    assert(
      datePickerHtml.includes(needle),
      entry + ': rendered DatePicker HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered DatePicker');

  const { ProgressBar } = lib;

  assert(
    ProgressBar && (typeof ProgressBar === 'function' || typeof ProgressBar === 'object'),
    entry + ': ProgressBar export is missing'
  );

  const progressBarHtml = renderToString(
    React.createElement(ProgressBar, { value: 40 })
  );

  for (const needle of [
    'role="progressbar"',
    'aria-valuemin="0"',
    'aria-valuemax="100"',
    'aria-valuenow="40"',
    'inset-surface',
    '40%'
  ]) {
    assert(
      progressBarHtml.includes(needle),
      entry + ': rendered ProgressBar HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered ProgressBar');

  const { Counter } = lib;

  assert(
    Counter && (typeof Counter === 'function' || typeof Counter === 'object'),
    entry + ': Counter export is missing'
  );

  const counterHtml = renderToString(
    React.createElement(Counter, { value: 13 })
  );

  for (const needle of [
    'role="img"',
    'aria-label="13"',
    'aria-hidden="true"',
    'digit-wrapper',
    'bg-hatched'
  ]) {
    assert(
      counterHtml.includes(needle),
      entry + ': rendered Counter HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered Counter');

  const { MessageBox } = lib;

  assert(
    MessageBox && (typeof MessageBox === 'function' || typeof MessageBox === 'object'),
    entry + ': MessageBox export is missing'
  );

  const messageBoxHtml = renderToString(
    React.createElement(
      MessageBox,
      {
        title: 'Confirm',
        buttons: [{ label: 'OK', default: true }, { label: 'Cancel' }]
      },
      'Are you sure?'
    )
  );

  for (const needle of [
    'role="alertdialog"',
    'aria-labelledby="',
    'aria-describedby="',
    'aria-modal="true"',
    'fixed',
    'Confirm',
    'Are you sure?',
    'OK',
    'Cancel',
    'button-primary'
  ]) {
    assert(
      messageBoxHtml.includes(needle),
      entry + ': rendered MessageBox HTML is missing ' + needle
    );
  }

  console.log('PASS ' + entry + ' rendered MessageBox');
}

const cjs = require('react95-tailwind');
const esm = await import('react95-tailwind/dist/index.mjs');
const entries = [
  ['cjs', cjs],
  ['esm', esm]
];

renderEntry('cjs', cjs);
renderEntry('esm', esm);

const stylesheetSpecifier = 'react95-tailwind/dist/index.css';
const resolvedStylesheets = {
  cjs: require.resolve(stylesheetSpecifier),
  esm: fileURLToPath(import.meta.resolve(stylesheetSpecifier))
};
for (const entry of ['cjs', 'esm']) {
  const resolved = resolvedStylesheets[entry];
  assert(
    typeof resolved === 'string' &&
      resolved.endsWith(path.join('react95-tailwind', 'dist', 'index.css')),
    entry + ': ' + stylesheetSpecifier + ' resolved to ' + resolved
  );
  assert(
    fs.statSync(resolved).isFile(),
    entry + ': resolved stylesheet does not exist: ' + resolved
  );
}
console.log(
  'PASS stylesheet react95-tailwind/dist/index.css resolves from the installed package (esm, cjs)'
);

const SUBPATH_EXPORTS = [
  ['react95-tailwind/styles.css', ['dist', 'styles.css']],
  ['react95-tailwind/index.css', ['dist', 'index.css']],
  ['react95-tailwind/fonts.css', ['dist', 'fonts.css']],
  ['react95-tailwind/themes/blue.css', ['dist', 'themes', 'blue.css']],
  ['react95-tailwind/fonts/ms_sans_serif.woff2', ['dist', 'fonts', 'ms_sans_serif.woff2']]
];
for (const [specifier, segments] of SUBPATH_EXPORTS) {
  const expected = path.join('react95-tailwind', ...segments);
  const resolved = {
    cjs: require.resolve(specifier),
    esm: fileURLToPath(import.meta.resolve(specifier))
  };
  for (const entry of ['cjs', 'esm']) {
    assert(
      typeof resolved[entry] === 'string' && resolved[entry].endsWith(expected),
      entry + ': ' + specifier + ' resolved to ' + resolved[entry]
    );
    assert(
      fs.statSync(resolved[entry]).isFile(),
      entry + ': resolved file does not exist: ' + resolved[entry]
    );
  }
}
console.log(
  'PASS stylesheets, themes and fonts subpaths resolve from the installed package (esm, cjs)'
);

const SUPPORTED_VALUES = ${JSON.stringify(SUPPORTED_VALUES)};

for (const [entry, lib] of entries) {
  for (const name of SUPPORTED_VALUES) {
    assert(
      lib[name] !== undefined && lib[name] !== null,
      entry + ': ' + name + ' export is missing'
    );
  }
  assert(
    lib.StyledButton === lib.Button,
    entry + ': StyledButton and Button are different values'
  );
}
console.log('PASS supported values in ESM and CJS');

const LEGACY_ALIASES = [
  ['Bar', 'Handle'],
  ['Cutout', 'ScrollView'],
  ['Desktop', 'Monitor'],
  ['Divider', 'Separator'],
  ['Fieldset', 'GroupBox'],
  ['List', 'MenuList'],
  ['ListItem', 'MenuListItem'],
  ['NumberField', 'NumberInput'],
  ['Panel', 'Frame'],
  ['Progress', 'ProgressBar'],
  ['TextField', 'TextInput'],
  ['Tree', 'TreeView']
];

for (const [entry, lib] of entries) {
  for (const [alias, target] of LEGACY_ALIASES) {
    assert(
      lib[alias] === lib[target],
      entry + ': ' + alias + ' and ' + target + ' are different values'
    );
  }
}
console.log('PASS legacy aliases match their targets in ESM and CJS');

function createProbe(useTheme) {
  return function ThemeProbe() {
    const { theme, setTheme } = useTheme();
    assert(
      theme !== null && typeof theme === 'object',
      'useTheme did not return a theme object'
    );
    assert(
      theme.name === 'original',
      'useTheme theme.name is ' + theme.name + ', expected original'
    );
    assert(
      typeof theme.material === 'string',
      'useTheme theme.material is not a string'
    );
    assert(
      !theme.material.startsWith('var('),
      'useTheme theme.material is still a var() reference: ' + theme.material
    );
    assert(
      typeof setTheme === 'function',
      'useTheme did not return a setTheme function'
    );
    return React.createElement(
      'span',
      null,
      'theme:' + theme.name + ':' + theme.material
    );
  };
}

for (const [entry, lib] of entries) {
  const ThemeProbe = createProbe(lib.useTheme);
  const html = renderToString(
    React.createElement(
      lib.ThemeProvider,
      { theme: 'original' },
      React.createElement(ThemeProbe)
    )
  );
  for (const needle of [
    'theme:original:',
    'data-theme="original"',
    'display:contents'
  ]) {
    assert(
      html.includes(needle),
      entry + ': SSR did not render ' + needle + ', got ' + html
    );
  }
}
console.log('PASS SSR of Frame, Button, ThemeProvider and useTheme');

for (const [entry, lib] of entries) {
  const customTheme = { name: 'sunset', material: '#f4a261' };
  const customHtml = renderToString(
    React.createElement(
      lib.ThemeProvider,
      { theme: customTheme },
      React.createElement('span', null, 'custom')
    )
  );
  for (const needle of ['data-theme="sunset"', '--t-material:#f4a261']) {
    assert(
      customHtml.includes(needle),
      entry + ': custom Theme SSR did not render ' + needle + ', got ' + customHtml
    );
  }
}
console.log(
  'PASS custom Theme object renders data-theme and inline --t-* custom property'
);

for (const [entry, lib] of entries) {
  const nestedHtml = renderToString(
    React.createElement(
      lib.ThemeProvider,
      { theme: 'original' },
      React.createElement(
        lib.ThemeProvider,
        { theme: 'candy' },
        React.createElement('span', null, 'inner')
      )
    )
  );
  assert(
    nestedHtml.includes('data-theme="original"'),
    entry + ': nested SSR is missing outer data-theme="original", got ' + nestedHtml
  );
  assert(
    nestedHtml.includes('data-theme="candy"'),
    entry + ': nested SSR is missing inner data-theme="candy", got ' + nestedHtml
  );
  assert(
    /<div data-theme="original"[^>]*><div data-theme="candy"/.test(nestedHtml),
    entry + ': inner provider is not nested inside the outer one, got ' + nestedHtml
  );
}
console.log(
  'PASS nested ThemeProvider themes only its own subtree with a distinct data-theme'
);

for (const [entry, lib] of entries) {
  const fallbackHtml = renderToString(
    React.createElement(
      lib.ThemeProvider,
      { theme: 'no-such-theme' },
      React.createElement('span', null, 'fallback')
    )
  );
  assert(
    fallbackHtml.includes('data-theme="original"'),
    entry + ': unknown theme name did not fall back to original, got ' + fallbackHtml
  );
}
console.log('PASS unknown theme name falls back to original');

for (const [entry, lib] of entries) {
  let seenTheme = null;
  let seenSetTheme = null;
  function OutsideProbe() {
    const scope = lib.useTheme();
    seenTheme = scope.theme;
    seenSetTheme = scope.setTheme;
    return React.createElement('span', null, 'outside');
  }
  let outsideHtml;
  try {
    outsideHtml = renderToString(React.createElement(OutsideProbe));
  } catch (error) {
    assert(false, entry + ': useTheme outside a provider threw: ' + error.message);
  }
  assert(
    outsideHtml.includes('outside'),
    entry + ': useTheme outside a provider did not render, got ' + outsideHtml
  );
  assert(
    seenTheme !== null && typeof seenTheme === 'object' && seenTheme.name === 'original',
    entry + ': useTheme outside a provider returned ' + JSON.stringify(seenTheme)
  );
  assert(
    typeof seenSetTheme === 'function',
    entry + ': useTheme outside a provider returned a non-callable setTheme'
  );
  try {
    seenSetTheme('aiee');
  } catch (error) {
    assert(
      false,
      entry + ': useTheme outside a provider setTheme threw: ' + error.message
    );
  }
}
console.log(
  'PASS useTheme outside ThemeProvider returns original with a callable no-op setTheme'
);

const styleReset = esm.styleReset;
assert(typeof styleReset === 'string', 'styleReset is not a string');
assert(
  styleReset.length > 500,
  'styleReset is too short: ' + styleReset.length + ' characters'
);
assert(
  styleReset.includes('margin: 0'),
  'styleReset does not contain "margin: 0"'
);
assert(
  styleReset.includes('@layer base'),
  'styleReset does not contain "@layer base"'
);

assert(
  typeof esm.frameVariants === 'function',
  'frameVariants is not a function'
);
const frameClasses = esm.frameVariants({ variant: 'window' });
assert(
  typeof frameClasses === 'string',
  'frameVariants did not return a string'
);
assert(
  frameClasses.includes('border-window'),
  'frameVariants output is missing border-window'
);

for (const [entry, lib] of entries) {
  assert(
    typeof lib.createScrollbars === 'function',
    entry + ': createScrollbars is not a function'
  );
  assert(
    lib.createScrollbars() === 'custom-scrollbar',
    entry + ': createScrollbars() is ' + lib.createScrollbars()
  );
  assert(
    lib.createScrollbars('flat').includes('custom-scrollbar-flat'),
    entry + ': createScrollbars("flat") is ' + lib.createScrollbars('flat')
  );
  assert(
    lib.createScrollbars('fancy') === 'custom-scrollbar',
    entry + ': createScrollbars("fancy") is ' + lib.createScrollbars('fancy')
  );
  assert(
    typeof lib.createInsetSurface === 'function',
    entry + ': createInsetSurface is not a function'
  );
  const inset = lib.createInsetSurface();
  assert(
    inset.includes('inset-surface') && inset.includes('inset-surface-shadow'),
    entry + ': createInsetSurface() is ' + inset
  );
  const insetFlat = lib.createInsetSurface({ shadow: false });
  assert(
    insetFlat.includes('inset-surface') &&
      !insetFlat.includes('inset-surface-shadow'),
    entry + ': createInsetSurface({ shadow: false }) is ' + insetFlat
  );
}
console.log(
  'PASS helpers styleReset, frameVariants, createScrollbars and createInsetSurface'
);
`;

const TYPES_SCRIPT = `import * as lib from 'react95-tailwind';
import type {
  AppBarProps,
  BorderStyles,
  ButtonProps,
  Color,
  ColorInputProps,
  CommonStyledProps,
  CommonThemeProps,
  DatePickerProps,
  DimensionValue,
  Direction,
  FlexProps,
  FrameProps,
  HTMLDataAttributes,
  NumberInputProps,
  Orientation,
  Sizes,
  Theme,
  ThemeName,
  ToolbarProps,
  VisuallyHiddenProps,
  WindowsTheme
} from 'react95-tailwind';

export const size: Sizes = 'md';
export const color: Color = '#000000';
export const borderStyle: BorderStyles = 'window';
export const direction: Direction = 'up';
export const orientation: Orientation = 'vertical';
export const dimension: DimensionValue = '50%';

export const styledProps: CommonStyledProps = { as: 'div', className: 'x' };
export const dataAttributes: HTMLDataAttributes = { 'data-probe': 'theme' };
export const themeProps: CommonThemeProps = { shadow: true, $disabled: false };
export const buttonProps: ButtonProps = { children: 'OK', size: 'sm' };
export const frameProps: FrameProps = { variant: 'window', shadow: true };
export const datePickerProps: DatePickerProps = { date: '2026-10-16', shadow: true };
export const appBarProps: AppBarProps = { children: 'x', fixed: false, position: 'absolute' };
export const toolbarProps: ToolbarProps = { children: 'x', noPadding: true, 'aria-label': 'Tools' };
export const flexProps: FlexProps = { direction: 'column', wrap: 'wrap', justify: 'space-between', align: 'center', alignContent: 'stretch', gap: 8, grow: true, padding: '4px 8px' };
export const visuallyHiddenProps: VisuallyHiddenProps = { as: 'caption', children: 'x' };

declare const theme: Theme;
export const themeNameFromTheme: string = theme.name;

export const themeName: ThemeName = 'blue';

// @ts-expect-error 'notATheme' is not a theme name
export const badThemeName: ThemeName = 'notATheme';

declare const windowsTheme: WindowsTheme;
export const windowsWindow: Color = windowsTheme.Window;

export const resetStyle: string = lib.styleReset;
export const windowClasses: string = lib.frameVariants({ variant: 'window' });

export const values = [
  lib.Button,
  lib.Frame,
  lib.StyledButton,
  lib.ThemeProvider,
  lib.useTheme
];

export const badVariant: ButtonProps = {
  // @ts-expect-error 'menu2' is not a Button variant
  variant: 'menu2'
};

// @ts-expect-error 'xl' is not a supported size
export const badSize: Sizes = 'xl';
`;

const TSCONFIG = {
  compilerOptions: {
    target: 'ES2020',
    module: 'ESNext',
    moduleResolution: 'bundler',
    jsx: 'react-jsx',
    lib: ['ES2020', 'DOM'],
    strict: true,
    noEmit: true,
    skipLibCheck: false,
    noUncheckedSideEffectImports: true,
    types: []
  },
  files: ['types.tsx']
};

function fail(message) {
  throw new Error(message);
}

function readRepoFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

function readDistScripts(directory, extension) {
  return fs
    .readdirSync(directory, { recursive: true })
    .map((entry) => String(entry))
    .filter((entry) => entry.endsWith(extension))
    .sort()
    .map((entry) => fs.readFileSync(path.join(directory, entry), 'utf8'))
    .join('\n');
}

function isFile(absolutePath) {
  try {
    return fs.statSync(absolutePath).isFile();
  } catch {
    return false;
  }
}

function assertEsmImports(source, specifier, label) {
  const pattern = new RegExp(`from\\s+["']${specifier}["']`);
  if (!pattern.test(source)) {
    fail(`${label} does not import "${specifier}"`);
  }
}

function assertCjsRequires(source, specifier, label) {
  const pattern = new RegExp(`require\\(\\s*["']${specifier}["']\\s*\\)`);
  if (!pattern.test(source)) {
    fail(`${label} does not require "${specifier}"`);
  }
}

function assertNoEmbeddedRuntime(source, label) {
  for (const marker of EMBEDDED_RUNTIME_MARKERS) {
    if (source.includes(marker)) {
      fail(`${label} embeds ${marker}`);
    }
  }
}

function readInstalledVersion(name) {
  const manifestPath = path.join(ROOT, 'node_modules', name, 'package.json');
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    fail(`cannot read ${name} version from node_modules: ${error.message}`);
  }
  if (typeof manifest.version !== 'string' || manifest.version.length === 0) {
    fail(`${name} has no version in node_modules/${name}/package.json`);
  }
  return manifest.version;
}

function requireReact19(name, version) {
  if (!version.startsWith('19.')) {
    fail(`${name} ${version} is not React 19. Apply the R95-2 dependency commit.`);
  }
  return version;
}

function main() {
  // 1. Build artifacts must exist.
  const missing = REQUIRED_ARTIFACTS.filter(
    (artifact) => !isFile(path.join(ROOT, artifact))
  );
  if (missing.length > 0) {
    fail(`missing build artifacts: ${missing.join(', ')}. Run npm run build first.`);
  }

  // 2. Static runtime assertions on the built files.
  const esm = readDistScripts(path.join(ROOT, 'dist'), '.mjs');
  const cjs = readDistScripts(path.join(ROOT, 'dist'), '.cjs');

  assertEsmImports(esm, 'react', 'dist/**/*.mjs');
  assertEsmImports(esm, 'react/jsx-runtime', 'dist/**/*.mjs');
  assertNoEmbeddedRuntime(esm, 'dist/**/*.mjs');

  assertCjsRequires(cjs, 'react', 'dist/**/*.cjs');
  assertCjsRequires(cjs, 'react/jsx-runtime', 'dist/**/*.cjs');
  assertNoEmbeddedRuntime(cjs, 'dist/**/*.cjs');

  console.log('PASS bundle uses the consumer React runtime (esm, cjs)');

  // 3. The repository itself must be installed against React 19.
  const reactVersion = requireReact19('react', readInstalledVersion('react'));
  const reactDomVersion = requireReact19(
    'react-dom',
    readInstalledVersion('react-dom')
  );
  const typescriptVersion = readInstalledVersion('typescript');
  const typesReactVersion = readInstalledVersion('@types/react');
  const typesReactDomVersion = readInstalledVersion('@types/react-dom');

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r95-consumer-'));
  try {
    // 4. Pack the library.
    const packDir = path.join(tempDir, 'pack');
    fs.mkdirSync(packDir);

    let packOutput;
    try {
      packOutput = execFileSync(
        'npm',
        ['pack', '--json', '--pack-destination', packDir],
        { cwd: ROOT, encoding: 'utf8', timeout: 180000 }
      );
    } catch (error) {
      fail(`npm pack failed: ${error.message}`);
    }

    let tarball = null;
    try {
      const parsed = JSON.parse(packOutput);
      if (Array.isArray(parsed) && parsed[0] && typeof parsed[0].filename === 'string') {
        tarball = path.join(packDir, parsed[0].filename);
      }
    } catch {
      // Fall through to scanning the pack directory.
    }
    if (!tarball || !fs.existsSync(tarball)) {
      const produced = fs.readdirSync(packDir).find((entry) => entry.endsWith('.tgz'));
      tarball = produced ? path.join(packDir, produced) : null;
    }
    if (!tarball) {
      fail('npm pack did not produce a tarball');
    }
    console.log(`PASS packed ${path.basename(tarball)}`);

    // 5. Write the React 19 fixture and install the tarball into it.
    const fixtureDir = path.join(tempDir, 'fixture');
    fs.mkdirSync(fixtureDir);

    const fixtureManifest = {
      name: 'r95-consumer-fixture',
      private: true,
      type: 'module',
      dependencies: {
        react: reactVersion,
        'react-dom': reactDomVersion,
        'react95-tailwind': `file:${tarball}`,
        typescript: typescriptVersion,
        '@types/react': typesReactVersion,
        '@types/react-dom': typesReactDomVersion
      }
    };
    fs.writeFileSync(
      path.join(fixtureDir, 'package.json'),
      `${JSON.stringify(fixtureManifest, null, 2)}\n`
    );
    fs.writeFileSync(path.join(fixtureDir, 'render.mjs'), RENDER_SCRIPT);
    fs.writeFileSync(path.join(fixtureDir, 'types.tsx'), TYPES_SCRIPT);
    fs.writeFileSync(
      path.join(fixtureDir, 'tsconfig.json'),
      `${JSON.stringify(TSCONFIG, null, 2)}\n`
    );

    try {
      execFileSync(
        'npm',
        ['install', '--no-audit', '--no-fund', '--loglevel=error'],
        {
          cwd: fixtureDir,
          encoding: 'utf8',
          timeout: 300000,
          stdio: ['ignore', 'pipe', 'pipe']
        }
      );
    } catch (error) {
      const detail = error.stderr ? `\n${error.stderr.trim()}` : '';
      fail(`npm install in the fixture failed: ${error.message}${detail}`);
    }
    console.log(`PASS installed react95-tailwind into a React ${reactVersion} fixture`);

    // 6. The installed tarball must use the consumer React runtime too.
    const installedEsm = readDistScripts(
      path.join(fixtureDir, 'node_modules', 'react95-tailwind', 'dist'),
      '.mjs'
    );
    assertEsmImports(installedEsm, 'react/jsx-runtime', 'installed dist/**/*.mjs');
    assertNoEmbeddedRuntime(installedEsm, 'installed dist/**/*.mjs');
    console.log('PASS installed tarball imports the consumer React runtime');

    // The packed CSS must ship the theme tokens and borders consumers style with.
    const installedCss = fs.readFileSync(
      path.join(fixtureDir, 'node_modules', 'react95-tailwind', 'dist', 'index.css'),
      'utf8'
    );
    if (installedCss.length <= CSS_MIN_LENGTH) {
      fail(
        `installed dist/index.css is too small: ${installedCss.length} characters`
      );
    }
    for (const needle of CSS_NEEDLES) {
      if (!installedCss.includes(needle)) {
        fail(`installed dist/index.css is missing ${needle}`);
      }
    }
    const themeSelectorCount = (installedCss.match(/\[data-theme=/g) || []).length;
    if (themeSelectorCount < CSS_MIN_THEME_SELECTORS) {
      fail(
        `installed dist/index.css has ${themeSelectorCount} [data-theme=] selectors, expected at least ${CSS_MIN_THEME_SELECTORS}`
      );
    }
    console.log('PASS installed CSS exposes the theme tokens');

    const installedDist = path.join(
      fixtureDir,
      'node_modules',
      'react95-tailwind',
      'dist'
    );
    const readInstalled = (relativePath, label) => {
      const absolute = path.join(installedDist, relativePath);
      let content;
      try {
        content = fs.readFileSync(absolute, 'utf8');
      } catch (error) {
        fail(`installed ${label} cannot be read: ${error.message}`);
      }
      if (content.length === 0) {
        fail(`installed ${label} is empty`);
      }
      return content;
    };

    const stylesCss = readInstalled('styles.css', 'dist/styles.css');
    for (const forbidden of ['@font-face', 'data:font', 'base64']) {
      if (stylesCss.includes(forbidden)) {
        fail(`installed dist/styles.css must not contain ${forbidden}`);
      }
    }
    const stylesThemeCount = (stylesCss.match(/\[data-theme=/g) || []).length;
    if (stylesThemeCount !== 1) {
      fail(
        `installed dist/styles.css has ${stylesThemeCount} [data-theme=] blocks, expected 1`
      );
    }
    for (const needle of [
      '[data-theme=original]',
      '--t-canvas:',
      '--color-canvas:',
      'border-window',
      '--space-4:',
      '--space-24:',
      'flex-1',
      'sr-only'
    ]) {
      if (!stylesCss.includes(needle)) {
        fail(`installed dist/styles.css is missing ${needle}`);
      }
    }
    console.log('PASS installed styles.css carries only the original theme and no fonts');

    const blueCss = readInstalled(
      path.join('themes', 'blue.css'),
      'dist/themes/blue.css'
    );
    for (const needle of ['[data-theme="blue"]', '--t-canvas:']) {
      if (!blueCss.includes(needle)) {
        fail(`installed dist/themes/blue.css is missing ${needle}`);
      }
    }
    console.log('PASS installed themes/blue.css carries the blue theme tokens');

    const fontsCss = readInstalled('fonts.css', 'dist/fonts.css');
    for (const needle of ['@font-face', './fonts/ms_sans_serif.woff2', './fonts/ms_sans_serif_bold.woff2']) {
      if (!fontsCss.includes(needle)) {
        fail(`installed dist/fonts.css is missing ${needle}`);
      }
    }
    if (!/font-display:\s*swap/.test(fontsCss)) {
      fail('installed dist/fonts.css is missing font-display: swap');
    }
    for (const font of ['ms_sans_serif.woff2', 'ms_sans_serif_bold.woff2']) {
      const fontPath = path.join(installedDist, 'fonts', font);
      if (!fs.existsSync(fontPath) || fs.statSync(fontPath).size === 0) {
        fail(`installed dist/fonts/${font} is missing or empty`);
      }
    }
    console.log('PASS installed fonts.css references the bundled woff2 fonts');

    // 7. Render Frame and Button through both entry points.
    let renderOutput;
    try {
      renderOutput = execFileSync(process.execPath, ['render.mjs'], {
        cwd: fixtureDir,
        encoding: 'utf8',
        timeout: 120000,
        stdio: ['ignore', 'pipe', 'pipe']
      });
    } catch (error) {
      if (error.stdout) process.stdout.write(error.stdout);
      if (error.stderr) process.stderr.write(error.stderr);
      fail(`fixture render failed: ${error.message}`);
    }
    process.stdout.write(renderOutput);

    // 8. The fixture's own TypeScript must accept the emitted declarations.
    const tscPath = path.join(
      fixtureDir,
      'node_modules',
      'typescript',
      'bin',
      'tsc'
    );
    let tscOutput;
    try {
      tscOutput = execFileSync(
        process.execPath,
        [tscPath, '-p', 'tsconfig.json'],
        {
          cwd: fixtureDir,
          encoding: 'utf8',
          timeout: 120000,
          stdio: ['ignore', 'pipe', 'pipe']
        }
      );
    } catch (error) {
      const stdout = error.stdout ? error.stdout.trim() : '';
      const stderr = error.stderr ? error.stderr.trim() : '';
      const detail = [stdout, stderr].filter(Boolean).join('\n');
      fail(
        `fixture type-check failed: ${error.message}${detail ? `\n${detail}` : ''}`
      );
    }
    if (tscOutput.trim()) process.stdout.write(tscOutput);
    console.log('PASS fixture declarations type-check against the installed package');
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  console.log('Consumer smoke test PASSED');
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
