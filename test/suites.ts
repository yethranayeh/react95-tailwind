export type PendingSuite = {
  /** Spec file path relative to the repo root. */
  path: string;
  /** Board task that ports this suite. */
  owner: string;
};

/** Suites that run today. `vitest.config.ts` includes them before collection. */
export const portedSuites: string[] = [
  'src/Frame/Frame.spec.tsx',
  'src/ColorInput/ColorInput.spec.tsx',
  'src/NumberInput/NumberInput.spec.tsx',
  'src/Button/Button.spec.tsx',
  'src/TailwindTheme/ThemeProvider.spec.tsx',
  'src/Window/Window.spec.tsx',
  'src/Window/WindowContent.spec.tsx',
  'src/Window/WindowHeader.spec.tsx',
  'src/GroupBox/GroupBox.spec.tsx',
  'src/TextInput/TextInput.spec.tsx',
  'src/Radio/Radio.spec.tsx',
  'src/Checkbox/Checkbox.spec.tsx',
  'src/MenuList/MenuList.spec.tsx',
  'src/MenuList/MenuListItem.spec.tsx',
  'src/Select/Select.spec.tsx',
  'src/Select/SelectNative.spec.tsx',
  'src/Slider/Slider.spec.tsx',
  'src/Tabs/Tabs.spec.tsx',
  'src/Tabs/Tab.spec.tsx',
  'src/Tabs/TabBody.spec.tsx',
  'src/Tabs/TabFrame.spec.tsx',
  'src/Tooltip/Tooltip.spec.tsx',
  'src/TreeView/TreeView.spec.tsx',
  'src/Anchor/Anchor.spec.tsx',
  'src/AppBar/AppBar.spec.tsx',
  'src/Avatar/Avatar.spec.tsx',
  'src/Handle/Handle.spec.tsx',
  'src/Hourglass/Hourglass.spec.tsx',
  'src/Monitor/Monitor.spec.tsx',
  'src/ScrollView/ScrollView.spec.tsx',
  'src/Separator/Separator.spec.tsx',
  'src/Table/Table.spec.tsx',
  'src/Table/TableBody.spec.tsx',
  'src/Table/TableDataCell.spec.tsx',
  'src/Table/TableHead.spec.tsx',
  'src/Table/TableHeadCell.spec.tsx',
  'src/Table/TableRow.spec.tsx',
  'src/Toolbar/Toolbar.spec.tsx',
  'src/DatePicker/DatePicker.spec.tsx',
  'src/Counter/Counter.spec.tsx',
  'src/ProgressBar/ProgressBar.spec.tsx',
  'src/MessageBox/MessageBox.spec.tsx',
  'src/Scrollbars/Scrollbars.spec.tsx',
  'src/Flex/Flex.spec.tsx',
  'src/VisuallyHidden/VisuallyHidden.spec.tsx'
];

/**
 * Inherited suites that are not ported yet. They are excluded before
 * collection so a broken import cannot abort the run.
 *
 * To port one: make it pass locally, move its entry into `portedSuites`,
 * and delete it here. `test/suite-inventory.spec.ts` fails when this list and
 * the spec files on disk drift apart.
 */
export const pendingSuites: PendingSuite[] = [];
