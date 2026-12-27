// The shared case list for the R95-8 comparison. Plain data, no React: both fixtures
// import it, and a shared module importing react would pull the wrong React tree into
// one side.
//
// Seventeen stages. Props are passed verbatim to Frame (stage `frame`), Button (stage
// `button`), TextInput or GroupBox (stage `form`), Radio or Checkbox (stage `switch`),
// MenuList or MenuListItem (stage `menu`), Select or SelectNative (stage `select`),
// Tabs, Tab or TabBody (stage `tabs`), Tooltip (stage `tooltip`), Slider (stage
// `slider`), TreeView (stage `tree`, whose `tree` field is the node data), Anchor,
// Separator, Handle, Avatar, Monitor or Hourglass (stage `primitives`), Toolbar and
// AppBar (stage `toolbar`), ScrollView or the Table family (stage `table`, whose
// `head` and `rows` fields are the table data), or NumberInput or ColorInput (stage
// `inputs`, whose `subject` is the wrapper `div` for NumberInput and the native
// `input[type=color]` for ColorInput), DatePicker__UNSTABLE (stage `datepicker`,
// which is a whole Window and is scaled by the case's `scale` to fit the cell; the
// subject is the Window root, marked through the forwarded ref), or Counter or
// ProgressBar (stage `display`, whose subject is the component root).
// `text` is the cell's label. `focus` means the case is captured with the subject
// focused. `form` means the button is rendered inside a <form>.
//
// `subject` names the element inside the cell that carries `data-subject`, which is
// the element all four surfaces read (probe, DOM tree, aria snapshot, pixel cell). For
// the Frame and Button stages it is the stage's own component; for the Form stage it is
// the native field for TextInput (the component renders a wrapper div and the
// input/textarea inside it) or the fieldset for GroupBox; for the Window stage it is one
// part of the composed Window, because the case renders a tree and the surface under
// test can be the window, its header, a button inside the header, or its content; for
// the Switch stage it is the hidden native input, which both libraries spread their
// remaining props onto, so the whole control is one leaf read there; for the Menu stage
// it is either the list itself (the `ul`) or one item of it (the `li` at
// `subjectIndex`), because the item's own roving tabindex is what the case measures; for
// the Select stage it is the custom control's trigger (`role="button"`, the element both
// libraries spread their remaining props onto) or the native control's `select`; for the
// Tabs stage it is the list root (`role="tablist"`), one tab inside that list (the one at
// `subjectIndex`), or the standalone Tab or TabBody the case renders on its own; for the
// Tooltip stage it is the tip span (both libraries spread their remaining props onto it),
// or the Button child the case renders; for the Slider stage it is the wrapper `div`,
// which both libraries spread their remaining props onto, so `data-subject` lands there
// and the cell still screenshots the whole track; for the TreeView stage it is the root
// `ul`, the first `summary` of a branch, or the first leaf `li > button`, because
// react95@4.0.0 spreads none of its remaining props and a case marks the element through
// the forwarded ref instead; for the Primitives stage all six components spread their
// remaining props onto the measured element, so `data-subject` lands there directly, and
// for the Table stage it is the ScrollView outer `div`, the
// `table` element, the first body `tr`, or the `th` at `subjectIndex`; for the Display
// stage it is the component root, since both libraries spread their remaining props
// onto it, so `data-subject` lands there directly.
// For every earlier stage, never the wrapper: neither library forwards props to it, so
// nothing could mark it.
//
// A window case's tree is described by the same data on both sides: `props` are the
// Window's own props, `header` (optional) is `{ text, active, button }` for the
// WindowHeader and a Button inside it, and `content` (optional) is `{ text, span }` for
// the WindowContent. Neither fixture adds a node the other does not render.

// One Window-stage entry. The seven window cases are composed trees rather than a single
// element with props, so the shape they share is built here once: `subject` says which
// element is measured, and `owner` says which task owns any difference the case finds.
const windowCase = (id, subject, { props = {}, header = null, content = null }) => ({
  id,
  stage: 'window',
  subject,
  owner: 'R95-20',
  props,
  header,
  content,
});

// One Form-stage entry. The nine textinput and four groupbox cases share this shape:
// `component` selects which element the fixtures render, `subject` names the one the
// four surfaces read, `label` is the GroupBox legend and `content` its children.
const formCase = (id, { component, subject, props = {}, label = null, content = null }) => ({
  id,
  stage: 'form',
  owner: 'R95-15',
  component,
  subject,
  props,
  label,
  content,
});

// One Switch-stage entry. The fifteen radio and checkbox cases share this shape:
// `component` selects which control the fixtures render, `subject` is the hidden native
// input both libraries spread their remaining props onto, and `label` is the control's
// own label text (rendered as the `label` prop, not as children).
const switchCase = (id, { component, props = {}, focus = false }) => ({
  id,
  stage: 'switch',
  owner: 'R95-16',
  component,
  subject: 'input',
  props,
  label: component === 'radio' ? 'Radio' : 'Checkbox',
  focus,
});

// One Menu-stage entry. The eleven menu cases render the same tree, a MenuList of
// MenuListItems, so the shape they share is built here once: `listProps` go to the list,
// each item is `{ text, props, switch }` (a `switch` item renders a `Checkbox` labelled
// 'Extra' instead of text, which is the label-in-menu reset the Switch port deferred to
// this one), `subject` is 'menu' (the `ul`) or 'menuitem' (the `li` at `subjectIndex`),
// and `focus` means the case is captured with that subject focused.
const menuCase = (
  id,
  { listProps = {}, items, subject = 'menu', subjectIndex = 0, focus = false }
) => ({
  id,
  stage: 'menu',
  owner: 'R95-13',
  listProps,
  items,
  subject,
  subjectIndex,
  focus,
});

// The three options every select case renders. Shared because both fixtures build the
// list from the case data, and the selected one is always 'twenty', so the display
// label is the same string on both sides.
const SELECT_OPTIONS = [
  { label: 'Ten', value: 'ten' },
  { label: 'Twenty', value: 'twenty' },
  { label: 'Thirty', value: 'thirty' },
];

// One Select-stage entry. The nine select cases share this shape: `component` selects
// the custom control (`'select'`) or its native sibling (`'native'`), `options` is the
// list both sides render, and `props` go to that component. `subject` follows from the
// component: the custom control's trigger (`role="button"`, where both libraries spread
// `data-subject`) or the native `select` (where they spread it instead). The wrapper is
// never the subject -- neither library forwards props to it. The value is uncontrolled
// with `defaultValue` so neither side needs an onChange to stay on 'twenty'.
const selectCase = (id, { component = 'select', props = {} }) => ({
  id,
  stage: 'select',
  owner: 'R95-17',
  component,
  subject: component === 'native' ? 'select' : 'trigger',
  options: SELECT_OPTIONS,
  props: { defaultValue: 'twenty', ...props },
});

// One Tabs-stage entry. `component` selects what the fixtures render: the whole list
// (`'tabs'`, a Tabs of Tabs), a standalone Tab (`'tab'`) or a standalone TabBody
// (`'tabbody'`). For the list, `tabs` is `[{ text, value, props }]` in render order and a
// missing `value` means the entry's index, which is what both fixtures pass to `Tab`;
// `subject` is then `'tablist'` (the root `div`, never the row wrapper) or `'tab'` (the
// tab at `subjectIndex`). For the two standalone components `text` is the children and
// `subject` names the component itself.
const tabsCase = (
  id,
  {
    component = 'tabs',
    props = {},
    tabs = [],
    subject = 'tab',
    subjectIndex = 0,
    focus = false,
    text = '',
  }
) => ({
  id,
  stage: 'tabs',
  owner: 'R95-21',
  component,
  props,
  tabs,
  subject,
  subjectIndex,
  focus,
  text,
});

// One Tooltip-stage entry. The five cases share this shape: `position` is the placement
// prop both fixtures pass to Tooltip, and `subject` names the element carrying
// `data-subject` -- the tip span (`'tip'`, where both libraries spread their remaining
// props) or the Button child (`'button'`). The child is always `Hover me`, as a plain
// span unless it is the Button.
const tooltipCase = (id, { position = 'top', subject = 'tip' } = {}) => ({
  id,
  stage: 'tooltip',
  owner: 'R95-22',
  position,
  subject,
});

// One Slider-stage entry. The nine slider cases share this shape: `props` go straight to
// Slider, and both libraries spread their remaining props onto the wrapper `div`, so
// `subject` is always `'slider'` (the wrapper) -- the cell still screenshots the whole
// track. Every case is uncontrolled with `defaultValue` so neither side needs a handler.
// The four labelled marks are shared by `slider-labels` and `slider-flat`.
const SLIDER_LABELLED_MARKS = [
  { value: 0, label: '0°C' },
  { value: 2, label: '2°C' },
  { value: 4, label: '4°C' },
  { value: 6, label: '6°C' },
];

const sliderCase = (id, { props = {} } = {}) => ({
  id,
  stage: 'slider',
  owner: 'R95-18',
  subject: 'slider',
  props,
});

// The plain trees every tree case renders. Both fixtures build the same nodes from this
// data, and `icon` is a string (both libraries render whatever node they are given).
// `TREE_BASIC`: a root branch `beverages` with two leaves, then a root leaf.
const TREE_BASIC = [
  {
    id: 'beverages',
    label: 'beverages',
    items: [
      { id: 'juice', label: 'juice' },
      { id: 'coffee', label: 'coffee' },
    ],
  },
  { id: 'readme', label: 'readme' },
];

// `TREE_NESTED`: three levels, so a branch inside a branch is rendered too.
const TREE_NESTED = [
  {
    id: 'beverages',
    label: 'beverages',
    items: [
      {
        id: 'juices',
        label: 'juices',
        items: [
          { id: 'apple', label: 'apple' },
          { id: 'orange', label: 'orange' },
        ],
      },
      { id: 'coffee', label: 'coffee' },
    ],
  },
];

// `TREE_ICONS`: `TREE_BASIC` with a folder icon on every branch and a cup on every leaf.
const TREE_ICONS = [
  {
    id: 'beverages',
    label: 'beverages',
    icon: '📁',
    items: [
      { id: 'juice', label: 'juice', icon: '🥤' },
      { id: 'coffee', label: 'coffee', icon: '🥤' },
    ],
  },
  { id: 'readme', label: 'readme', icon: '🥤' },
];

// `TREE_BASIC` with the first root node disabled: the tree's own `disabled` prop disables
// every node, a node's `disabled` disables that subtree.
const TREE_DISABLED_ITEM = [
  {
    id: 'beverages',
    label: 'beverages',
    disabled: true,
    items: [
      { id: 'juice', label: 'juice' },
      { id: 'coffee', label: 'coffee' },
    ],
  },
  { id: 'readme', label: 'readme' },
];

// One TreeView-stage entry. `tree` is the node data above and `props` go straight to
// TreeView (`defaultExpanded`, `defaultSelected`, `disabled`). `subject` names the
// element the four surfaces read: the root `ul`, a branch's `summary`, or a leaf's
// `li > button`; both fixtures mark it through the forwarded ref, since
// react95@4.0.0 does not spread remaining props onto any of them. `focus` means the case
// is captured with that subject focused.
const treeCase = (id, { props = {}, tree, subject = 'tree', focus = false }) => ({
  id,
  stage: 'tree',
  owner: 'R95-24',
  props,
  tree,
  subject,
  focus,
});

// One Primitives-stage entry. The eleven cases share this shape: `component` selects
// which of the six primitives the fixtures render (`anchor`, `separator`, `handle`,
// `avatar`, `monitor` or `hourglass`), `props` go straight to it, and `children` is
// its optional content. All six libraries spread their remaining props onto the
// measured element, so `data-subject` lands there directly.
const primitivesCase = (id, { component, props = {}, children = undefined }) => ({
  id,
  stage: 'primitives',
  owner: 'R95-11',
  component,
  props,
  children,
});

// A compact deterministic SVG data URI for the Avatar image case, so both sides load
// the same pixels without a network request.
const AVATAR_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='50' height='50'%3E%3Crect width='50' height='50' fill='%23008080'/%3E%3Ccircle cx='25' cy='20' r='10' fill='%23ffffff'/%3E%3Crect x='12' y='32' width='26' height='14' fill='%23ffffff'/%3E%3C/svg%3E";
// One Toolbar-stage entry. `props` go straight to Toolbar (where `aria-label` is what
// makes a toolbar named, so the fork gives it role/toolbar and roving tabindexes),
// `buttons` are the Button labels in order, `input` (a placeholder string or null)
// renders a TextInput between the first and second button, and `popup` (a label or
// null) appends a `<Button aria-haspopup='listbox'>` trigger. `subject` is `'toolbar'`
// (the root, where both libraries spread their remaining props) or `'button'` (the
// first Button, marked and focused); `focus` means the case is captured with that
// subject focused.
const toolbarCase = (
  id,
  {
    props = {},
    buttons = [],
    input = null,
    popup = null,
    focus = false,
    subject = 'toolbar',
  } = {}
) => ({
  id,
  stage: 'toolbar',
  owner: 'R95-12',
  component: 'toolbar',
  props,
  buttons,
  input,
  popup,
  focus,
  subject,
});

// One AppBar-stage entry. `props` go straight to AppBar and `wrapper` is the inline
// style of a wrapping div that establishes the containing block (`null` for no
// wrapper); the fixtures render the same unnamed Toolbar with two Buttons inside it.
// Both libraries spread `data-subject` onto the AppBar root itself.
const appbarCase = (id, { props = {}, wrapper = null } = {}) => ({
  id,
  stage: 'toolbar',
  owner: 'R95-12',
  component: 'appbar',
  subject: 'appbar',
  props,
  wrapper,
});

// The default table every table case renders: head `{ text, sort, disabled,
// interactive }` cells and body rows of cell strings. Shared because both fixtures build
// the markup from the case data.
const TABLE_HEAD = [{ text: 'Type' }, { text: 'Name' }, { text: 'Level', disabled: true }];
const TABLE_ROWS = [
  ['Grass', 'Bulbasaur', '64'],
  ['Fire', 'Charizard', '209'],
];

// One ScrollView case for the Table stage. `props` go straight to ScrollView and `lines`
// is the number of overflowing paragraphs inside it.
const scrollViewCase = (id, { props = {}, lines = 8, wide = true }) => ({
  id,
  stage: 'table',
  owner: 'R95-14',
  component: 'scrollview',
  subject: 'scrollview',
  props,
  lines,
  wide,
});

// One Table case for the Table stage. `subject` names the measured element (`table`,
// `row` for the first body row, or `headcell` for the `th` at `subjectIndex`), and
// `head`/`rows` are the table data both fixtures render.
const tableCase = (
  id,
  { subject = 'table', subjectIndex = 0, head = TABLE_HEAD, rows = TABLE_ROWS }
) => ({
  id,
  stage: 'table',
  owner: 'R95-14',
  component: 'table',
  subject,
  subjectIndex,
  head,
  rows,
});

// One Inputs-stage entry. The fourteen numberinput and colorinput cases share this
// shape: `component` selects which control the fixtures render, `subject` names the
// element both libraries spread their remaining props onto (`wrapper` for NumberInput's
// wrapper div, `input` for ColorInput's native `input[type=color]`), and `props` go
// straight to that component. `focus` means the case is captured with that subject
// focused.
const inputsCase = (id, { component, subject, props = {}, focus = false }) => ({
  id,
  stage: 'inputs',
  owner: 'R95-19',
  component,
  subject,
  props,
  focus,
});

// One DatePicker-stage entry. The DatePicker is a whole Window (~278x409 px), so the
// fixtures scale it by `scale` inside the 200x120 cell; `props` go straight to it, and
// `callbacks` decides whether the no-op onAccept/onCancel handlers are passed (without
// them both action buttons render disabled, as in the reference).
const datepickerCase = (id, { props = {}, callbacks = true, scale = 0.28 } = {}) => ({
  id,
  stage: 'datepicker',
  owner: 'R95-25',
  props,
  callbacks,
  scale,
});

// One Display-stage entry. The thirteen Counter and ProgressBar cases share this shape:
// `component` selects which of the two fixtures render (`'progressbar'` or `'counter'`),
// `props` go straight to it, and `subject` is the component root -- both libraries spread
// their remaining props onto it, so `data-subject` lands there directly.
const displayCase = (id, { component, props = {} }) => ({
  id,
  stage: 'display',
  owner: 'R95-23',
  component,
  subject: component === 'counter' ? 'counter' : 'progressbar',
  props,
});

export const CASES = [
  { id: 'frame-window', stage: 'frame', subject: 'frame', props: { variant: 'window', shadow: false }, text: 'Aa 123' },
  { id: 'frame-window-shadow', stage: 'frame', subject: 'frame', props: { variant: 'window', shadow: true }, text: 'Aa 123' },
  { id: 'frame-button', stage: 'frame', subject: 'frame', props: { variant: 'button', shadow: false }, text: 'Aa 123' },
  { id: 'frame-button-shadow', stage: 'frame', subject: 'frame', props: { variant: 'button', shadow: true }, text: 'Aa 123' },
  { id: 'frame-field', stage: 'frame', subject: 'frame', props: { variant: 'field', shadow: false }, text: 'Aa 123' },
  { id: 'frame-field-shadow', stage: 'frame', subject: 'frame', props: { variant: 'field', shadow: true }, text: 'Aa 123' },
  { id: 'frame-status', stage: 'frame', subject: 'frame', props: { variant: 'status', shadow: false }, text: 'Aa 123' },
  { id: 'frame-status-shadow', stage: 'frame', subject: 'frame', props: { variant: 'status', shadow: true }, text: 'Aa 123' },
  { id: 'frame-outside', stage: 'frame', subject: 'frame', props: { variant: 'outside', shadow: false }, text: 'Aa 123' },
  { id: 'frame-outside-shadow', stage: 'frame', subject: 'frame', props: { variant: 'outside', shadow: true }, text: 'Aa 123' },
  { id: 'frame-inside', stage: 'frame', subject: 'frame', props: { variant: 'inside', shadow: false }, text: 'Aa 123' },
  { id: 'frame-inside-shadow', stage: 'frame', subject: 'frame', props: { variant: 'inside', shadow: true }, text: 'Aa 123' },
  { id: 'frame-well', stage: 'frame', subject: 'frame', props: { variant: 'well', shadow: false }, text: 'Aa 123' },
  { id: 'frame-well-shadow', stage: 'frame', subject: 'frame', props: { variant: 'well', shadow: true }, text: 'Aa 123' },
  { id: 'frame-raised', stage: 'frame', subject: 'frame', props: { variant: 'raised', shadow: false }, text: 'Aa 123' },
  { id: 'frame-raised-shadow', stage: 'frame', subject: 'frame', props: { variant: 'raised', shadow: true }, text: 'Aa 123' },

  { id: 'button-default', stage: 'button', subject: 'button', props: { variant: 'default' }, text: 'OK' },
  { id: 'button-default-active', stage: 'button', subject: 'button', props: { variant: 'default', active: true }, text: 'OK' },
  { id: 'button-raised', stage: 'button', subject: 'button', props: { variant: 'raised' }, text: 'OK' },
  { id: 'button-raised-active', stage: 'button', subject: 'button', props: { variant: 'raised', active: true }, text: 'OK' },
  { id: 'button-flat', stage: 'button', subject: 'button', props: { variant: 'flat' }, text: 'OK' },
  { id: 'button-flat-active', stage: 'button', subject: 'button', props: { variant: 'flat', active: true }, text: 'OK' },
  { id: 'button-thin', stage: 'button', subject: 'button', props: { variant: 'thin' }, text: 'OK' },
  { id: 'button-menu', stage: 'button', subject: 'button', props: { variant: 'menu' }, text: 'OK' },
  { id: 'button-disabled', stage: 'button', subject: 'button', props: { variant: 'default', disabled: true }, text: 'OK' },
  { id: 'button-primary', stage: 'button', subject: 'button', props: { variant: 'default', primary: true }, text: 'OK' },
  { id: 'button-primary-disabled', stage: 'button', subject: 'button', props: { variant: 'default', primary: true, disabled: true }, text: 'OK' },
  { id: 'button-square-md', stage: 'button', subject: 'button', props: { variant: 'default', square: true, size: 'md' }, text: 'OK' },
  { id: 'button-fullwidth', stage: 'button', subject: 'button', props: { variant: 'default', fullWidth: true }, text: 'OK' },
  { id: 'button-size-sm', stage: 'button', subject: 'button', props: { variant: 'default', size: 'sm' }, text: 'OK' },
  { id: 'button-size-lg', stage: 'button', subject: 'button', props: { variant: 'default', size: 'lg' }, text: 'OK' },
  { id: 'button-focus', stage: 'button', subject: 'button', props: { variant: 'default' }, text: 'OK', focus: true },
  { id: 'button-flat-focus', stage: 'button', subject: 'button', props: { variant: 'flat' }, text: 'OK', focus: true },
  { id: 'button-in-form', stage: 'button', subject: 'button', props: { variant: 'default' }, text: 'OK', form: true },

  windowCase('window', 'window', {
    header: { text: 'Window' },
    content: { span: true },
  }),
  windowCase('window-no-shadow', 'window', {
    props: { shadow: false },
    header: { text: 'Window' },
    content: { span: true },
  }),
  windowCase('window-resizable', 'window', {
    props: { resizable: true },
    header: { text: 'Window' },
    content: { span: true },
  }),
  windowCase('window-header', 'window-header', {
    header: { text: 'Window' },
  }),
  windowCase('window-header-inactive', 'window-header', {
    header: { text: 'Window', active: false },
  }),
  windowCase('window-header-button', 'button', {
    header: { text: 'Window', button: 'X' },
  }),
  windowCase('window-content', 'window-content', {
    content: { text: 'Aa 123' },
  }),

  formCase('textinput-default', {
    component: 'textinput',
    subject: 'input',
    props: { fullWidth: true, defaultValue: 'Aa 123' },
  }),
  formCase('textinput-auto', {
    component: 'textinput',
    subject: 'input',
    props: { defaultValue: 'Aa 123' },
  }),
  formCase('textinput-flat', {
    component: 'textinput',
    subject: 'input',
    props: { variant: 'flat', fullWidth: true, defaultValue: 'Aa 123' },
  }),
  formCase('textinput-multiline', {
    component: 'textinput',
    subject: 'input',
    props: { multiline: true, rows: 3, fullWidth: true, defaultValue: 'Aa 123' },
  }),
  formCase('textinput-placeholder', {
    component: 'textinput',
    subject: 'input',
    props: { fullWidth: true, placeholder: 'Type here...' },
  }),
  formCase('textinput-disabled', {
    component: 'textinput',
    subject: 'input',
    props: { fullWidth: true, disabled: true, defaultValue: 'Aa 123' },
  }),
  formCase('textinput-disabled-flat', {
    component: 'textinput',
    subject: 'input',
    props: { variant: 'flat', fullWidth: true, disabled: true, defaultValue: 'Aa 123' },
  }),
  formCase('textinput-disabled-multiline', {
    component: 'textinput',
    subject: 'input',
    props: { multiline: true, rows: 2, fullWidth: true, disabled: true, defaultValue: 'Aa 123' },
  }),
  formCase('textinput-no-shadow', {
    component: 'textinput',
    subject: 'input',
    props: { shadow: false, fullWidth: true, defaultValue: 'Aa 123' },
  }),

  formCase('groupbox-default', {
    component: 'groupbox',
    subject: 'groupbox',
    props: {},
    label: 'Label here',
    content: 'Some content here',
  }),
  formCase('groupbox-flat', {
    component: 'groupbox',
    subject: 'groupbox',
    props: { variant: 'flat' },
    label: 'Label here',
    content: 'Some content here',
  }),
  formCase('groupbox-disabled', {
    component: 'groupbox',
    subject: 'groupbox',
    props: { disabled: true },
    label: 'Disabled',
    content: 'Some content here',
  }),
  formCase('groupbox-no-label', {
    component: 'groupbox',
    subject: 'groupbox',
    props: {},
    content: 'Some content here',
  }),

  switchCase('radio-unchecked', { component: 'radio', props: {} }),
  switchCase('radio-checked', { component: 'radio', props: { checked: true } }),
  switchCase('radio-disabled', { component: 'radio', props: { disabled: true } }),
  switchCase('radio-checked-disabled', { component: 'radio', props: { checked: true, disabled: true } }),
  switchCase('radio-flat', { component: 'radio', props: { variant: 'flat' } }),
  switchCase('radio-flat-checked', { component: 'radio', props: { variant: 'flat', checked: true } }),
  switchCase('radio-focus', { component: 'radio', props: {}, focus: true }),

  switchCase('checkbox-unchecked', { component: 'checkbox', props: {} }),
  switchCase('checkbox-checked', { component: 'checkbox', props: { checked: true, readOnly: true } }),
  switchCase('checkbox-indeterminate', { component: 'checkbox', props: { indeterminate: true } }),
  switchCase('checkbox-disabled', { component: 'checkbox', props: { disabled: true } }),
  switchCase('checkbox-checked-disabled', {
    component: 'checkbox',
    props: { checked: true, readOnly: true, disabled: true },
  }),
  switchCase('checkbox-flat', { component: 'checkbox', props: { variant: 'flat' } }),
  switchCase('checkbox-flat-checked', {
    component: 'checkbox',
    props: { variant: 'flat', checked: true, readOnly: true },
  }),
  switchCase('checkbox-focus', { component: 'checkbox', props: {}, focus: true }),

  menuCase('menu-list', {
    items: [
      { text: 'Open', props: { size: 'sm' } },
      { text: 'Close', props: { size: 'sm' } },
    ],
  }),
  menuCase('menu-list-inline', {
    listProps: { inline: true },
    items: [
      { text: 'Open', props: { size: 'sm' } },
      { text: 'Save', props: { size: 'sm' } },
      { text: 'Close', props: { size: 'sm' } },
    ],
  }),
  menuCase('menu-list-fullwidth', {
    listProps: { fullWidth: true },
    items: [
      { text: 'Open', props: { size: 'sm' } },
      { text: 'Close', props: { size: 'sm' } },
    ],
  }),
  menuCase('menu-item-primary', {
    items: [
      { text: 'Open', props: { size: 'sm', primary: true } },
      { text: 'Close', props: { size: 'sm' } },
    ],
    subject: 'menuitem',
    subjectIndex: 0,
  }),
  menuCase('menu-item-disabled', {
    items: [
      { text: 'Open', props: { size: 'sm' } },
      { text: 'Close', props: { size: 'sm', disabled: true } },
    ],
    subject: 'menuitem',
    subjectIndex: 1,
  }),
  menuCase('menu-item-square', {
    items: [{ text: '🌿', props: { square: true } }],
    subject: 'menuitem',
    subjectIndex: 0,
  }),
  menuCase('menu-item-size-sm', {
    items: [{ text: 'Open', props: { size: 'sm' } }],
    subject: 'menuitem',
    subjectIndex: 0,
  }),
  menuCase('menu-item-size-md', {
    items: [{ text: 'Open', props: { size: 'md' } }],
    subject: 'menuitem',
    subjectIndex: 0,
  }),
  menuCase('menu-item-size-lg', {
    items: [{ text: 'Open' }],
    subject: 'menuitem',
    subjectIndex: 0,
  }),
  menuCase('menu-list-focus', {
    items: [
      { text: 'Open', props: { size: 'sm', tabIndex: 0 } },
      { text: 'Close', props: { size: 'sm' } },
    ],
    subject: 'menuitem',
    subjectIndex: 0,
    focus: true,
  }),
  menuCase('menu-item-switch', {
    items: [{ switch: true }],
    subject: 'menuitem',
    subjectIndex: 0,
  }),

  selectCase('select-default', {}),
  selectCase('select-flat', { props: { variant: 'flat' } }),
  selectCase('select-width', { props: { width: '160px' } }),
  selectCase('select-no-shadow', { props: { shadow: false } }),
  selectCase('select-disabled', { props: { disabled: true } }),
  selectCase('select-disabled-flat', { props: { variant: 'flat', disabled: true } }),

  selectCase('select-native', { component: 'native' }),
  selectCase('select-native-flat', { component: 'native', props: { variant: 'flat' } }),
  selectCase('select-native-disabled', { component: 'native', props: { disabled: true } }),

  tabsCase('tabs-default', {
    props: { value: 0 },
    tabs: [{ text: 'One' }, { text: 'Two' }, { text: 'Three' }],
    subject: 'tab',
    subjectIndex: 0,
  }),
  tabsCase('tabs-tablist', {
    props: { value: 0 },
    tabs: [{ text: 'One' }, { text: 'Two' }, { text: 'Three' }],
    subject: 'tablist',
  }),
  tabsCase('tabs-selected', {
    props: { value: 1 },
    tabs: [{ text: 'One' }, { text: 'Two' }, { text: 'Three' }],
    subject: 'tab',
    subjectIndex: 1,
  }),
  tabsCase('tabs-multirow', {
    props: { value: 0, rows: 2 },
    tabs: [
      { text: 'One' },
      { text: 'Two' },
      { text: 'Three' },
      { text: 'Four' },
      { text: 'Five' },
      { text: 'Six' },
    ],
    subject: 'tab',
    subjectIndex: 0,
  }),
  tabsCase('tabs-multirow-reorder', {
    props: { value: 4, rows: 3 },
    tabs: [
      { text: 'One' },
      { text: 'Two' },
      { text: 'Three' },
      { text: 'Four' },
      { text: 'Five' },
      { text: 'Six' },
      { text: 'Seven' },
      { text: 'Eight' },
      { text: 'Nine' },
    ],
    subject: 'tab',
    subjectIndex: 4,
  }),
  tabsCase('tabs-tab', {
    component: 'tab',
    props: { selected: true },
    text: 'Shoes',
    subject: 'tab',
  }),
  tabsCase('tabs-tab-plain', {
    component: 'tab',
    text: 'Shoes',
    subject: 'tab',
  }),
  tabsCase('tabs-tab-disabled', {
    component: 'tab',
    props: { disabled: true },
    text: 'Shoes',
    subject: 'tab',
  }),
  tabsCase('tabs-body', {
    component: 'tabbody',
    text: 'Order details',
    subject: 'tabbody',
  }),

  tooltipCase('tooltip-top', { position: 'top' }),
  tooltipCase('tooltip-bottom', { position: 'bottom' }),
  tooltipCase('tooltip-left', { position: 'left' }),
  tooltipCase('tooltip-right', { position: 'right' }),
  tooltipCase('tooltip-trigger', { subject: 'button' }),

  sliderCase('slider-default', { props: { defaultValue: 30 } }),
  sliderCase('slider-marks', {
    props: { marks: true, min: 0, max: 6, step: 1, defaultValue: 3 },
  }),
  sliderCase('slider-labels', {
    props: { marks: SLIDER_LABELLED_MARKS, min: 0, max: 6, step: 1, defaultValue: 2 },
  }),
  sliderCase('slider-step-null', {
    props: { step: null, marks: [{ value: 0 }, { value: 20 }, { value: 30 }], defaultValue: 20 },
  }),
  sliderCase('slider-flat', {
    props: { variant: 'flat', marks: SLIDER_LABELLED_MARKS, min: 0, max: 6, step: 1, defaultValue: 2 },
  }),
  sliderCase('slider-disabled', {
    props: { disabled: true, marks: true, min: 0, max: 6, step: 1, defaultValue: 2 },
  }),
  sliderCase('slider-flat-disabled', {
    props: { variant: 'flat', disabled: true, marks: true, defaultValue: 2 },
  }),
  sliderCase('slider-vertical', {
    props: { orientation: 'vertical', size: '80px', marks: true, min: 0, max: 6, step: 1, defaultValue: 2 },
  }),
  sliderCase('slider-bounds', {
    props: { min: 6, max: 108, step: 10, defaultValue: 96 },
  }),

  treeCase('tree-default', { tree: TREE_BASIC }),
  treeCase('tree-expanded', {
    tree: TREE_BASIC,
    props: { defaultExpanded: ['beverages'] },
  }),
  treeCase('tree-nested', {
    tree: TREE_NESTED,
    props: { defaultExpanded: ['beverages', 'juices'] },
  }),
  treeCase('tree-selected', {
    tree: TREE_NESTED,
    props: { defaultExpanded: ['beverages', 'juices'], defaultSelected: 'orange' },
  }),
  treeCase('tree-icons', {
    tree: TREE_ICONS,
    props: { defaultExpanded: ['beverages'] },
  }),
  treeCase('tree-disabled', {
    tree: TREE_BASIC,
    props: { disabled: true },
  }),
  treeCase('tree-disabled-item', {
    tree: TREE_DISABLED_ITEM,
    props: { defaultExpanded: ['beverages'] },
  }),
  treeCase('tree-focus', {
    tree: TREE_BASIC,
    subject: 'control',
    focus: true,
  }),
  treeCase('tree-focus-branch', {
    tree: TREE_BASIC,
    subject: 'summary',
    focus: true,
  }),

  primitivesCase('anchor-default', {
    component: 'anchor',
    props: { href: 'https://example.com', target: '_blank' },
    children: 'Everybody likes this',
  }),
  primitivesCase('anchor-plain', {
    component: 'anchor',
    props: { href: 'https://example.com', target: '_blank', underline: false },
    children: 'Everybody likes this',
  }),
  primitivesCase('separator-horizontal', { component: 'separator', props: {} }),
  primitivesCase('separator-vertical', {
    component: 'separator',
    props: { orientation: 'vertical', size: 43 },
  }),
  primitivesCase('handle-default', { component: 'handle', props: { size: 35 } }),
  primitivesCase('avatar-image', {
    component: 'avatar',
    props: { src: AVATAR_SVG, alt: 'Avatar', size: 50 },
  }),
  primitivesCase('avatar-children', {
    component: 'avatar',
    props: { size: 50 },
    children: 'AK',
  }),
  primitivesCase('avatar-square', {
    component: 'avatar',
    props: { size: 50, square: true, noBorder: true },
    children: 'AK',
  }),
  primitivesCase('monitor-default', {
    component: 'monitor',
    props: { backgroundStyles: { background: 'blue' } },
  }),
  primitivesCase('monitor-children', {
    component: 'monitor',
    props: { backgroundStyles: { background: 'blue' } },
    children: 'Hi!',
  }),
  primitivesCase('hourglass-default', { component: 'hourglass', props: { size: 32 } }),
  toolbarCase('toolbar-default', {
    buttons: ['Bold', 'Italic', 'Underline'],
  }),
  toolbarCase('toolbar-no-padding', {
    props: { noPadding: true },
    buttons: ['Bold', 'Italic', 'Underline'],
  }),
  toolbarCase('toolbar-named', {
    props: { 'aria-label': 'Formatting' },
    buttons: ['Bold', 'Italic', 'Underline'],
  }),
  toolbarCase('toolbar-focus', {
    props: { 'aria-label': 'Formatting' },
    buttons: ['Bold', 'Italic', 'Underline'],
    subject: 'button',
    focus: true,
  }),
  toolbarCase('toolbar-input', {
    props: { 'aria-label': 'Formatting' },
    buttons: ['Bold', 'Italic'],
    input: 'Search...',
  }),
  toolbarCase('toolbar-popup', {
    props: { 'aria-label': 'Formatting' },
    buttons: ['Cut', 'Copy'],
    popup: 'Open',
  }),

  appbarCase('appbar-fixed', {
    wrapper: { position: 'relative', transform: 'translateZ(0)', width: '100%', height: '100%' },
  }),
  appbarCase('appbar-absolute', {
    props: { fixed: false },
    wrapper: { position: 'relative', width: '100%', height: '100%' },
  }),
  appbarCase('appbar-sticky', {
    props: { position: 'sticky' },
  }),
  scrollViewCase('scroll-view', {
    props: { style: { width: '168px', height: '88px' } },
    lines: 8,
  }),
  scrollViewCase('scroll-view-no-shadow', {
    props: { shadow: false, style: { width: '168px', height: '88px' } },
    lines: 8,
  }),
  scrollViewCase('scroll-view-fit', {
    props: { style: { width: '168px' } },
    lines: 1,
    wide: false,
  }),
  tableCase('table-default', { subject: 'table' }),
  tableCase('table-row', { subject: 'row' }),
  tableCase('table-head-cell', {
    subject: 'headcell',
    subjectIndex: 0,
    head: [{ text: 'Type', sort: 'asc' }, { text: 'Name' }, { text: 'Level', disabled: true }],
  }),
  tableCase('table-head-cell-desc', {
    subject: 'headcell',
    subjectIndex: 0,
    head: [{ text: 'Type', sort: 'desc' }, { text: 'Name' }, { text: 'Level', disabled: true }],
  }),
  tableCase('table-head-cell-disabled', {
    subject: 'headcell',
    subjectIndex: 2,
  }),
  tableCase('table-head-cell-clickable', {
    subject: 'headcell',
    subjectIndex: 0,
    head: [
      { text: 'Type', sort: 'asc', interactive: true },
      { text: 'Name' },
      { text: 'Level', disabled: true },
    ],
  }),

  inputsCase('number-input-default', {
    component: 'numberinput',
    subject: 'wrapper',
    props: { defaultValue: 3, width: 130 },
  }),
  inputsCase('number-input-step', {
    component: 'numberinput',
    subject: 'wrapper',
    props: { defaultValue: 1.5, step: 1.5, min: 1.5, max: 9, width: 130 },
  }),
  inputsCase('number-input-flat', {
    component: 'numberinput',
    subject: 'wrapper',
    props: { variant: 'flat', defaultValue: 1995, width: 130 },
  }),
  inputsCase('number-input-disabled', {
    component: 'numberinput',
    subject: 'wrapper',
    props: { disabled: true, defaultValue: 2020, width: 130 },
  }),
  inputsCase('number-input-disabled-flat', {
    component: 'numberinput',
    subject: 'wrapper',
    props: { variant: 'flat', disabled: true, defaultValue: 2020, width: 130 },
  }),
  inputsCase('number-input-readonly', {
    component: 'numberinput',
    subject: 'wrapper',
    props: { readOnly: true, value: 42, width: 130 },
  }),
  inputsCase('number-input-auto-width', {
    component: 'numberinput',
    subject: 'wrapper',
    props: { defaultValue: 10 },
  }),

  inputsCase('color-input-default', {
    component: 'colorinput',
    subject: 'input',
    props: { defaultValue: '#00f' },
  }),
  inputsCase('color-input-value', {
    component: 'colorinput',
    subject: 'input',
    props: { defaultValue: '#f0f0dd' },
  }),
  inputsCase('color-input-flat', {
    component: 'colorinput',
    subject: 'input',
    props: { variant: 'flat', defaultValue: '#00f' },
  }),
  inputsCase('color-input-disabled', {
    component: 'colorinput',
    subject: 'input',
    props: { disabled: true, defaultValue: '#00f' },
  }),
  inputsCase('color-input-disabled-flat', {
    component: 'colorinput',
    subject: 'input',
    props: { variant: 'flat', disabled: true, defaultValue: '#00f' },
  }),
  inputsCase('color-input-focus', {
    component: 'colorinput',
    subject: 'input',
    props: { defaultValue: '#00f' },
    focus: true,
  }),
  inputsCase('color-input-labelled', {
    component: 'colorinput',
    subject: 'input',
    props: { 'aria-label': 'Accent color', defaultValue: '#008080' },
  }),

  datepickerCase('datepicker-default', {
    props: { date: '2026-10-16T00:00:00.000Z' },
  }),
  datepickerCase('datepicker-no-callbacks', {
    props: { date: '2026-10-16T00:00:00.000Z' },
    callbacks: false,
  }),
  datepickerCase('datepicker-no-shadow', {
    props: { date: '2026-10-16T00:00:00.000Z', shadow: false },
  }),
  datepickerCase('datepicker-leap', {
    props: { date: '2024-02-29T00:00:00.000Z' },
  }),

  displayCase('progress-bar-default', {
    component: 'progressbar',
    props: { value: 40 },
  }),
  displayCase('progress-bar-zero', {
    component: 'progressbar',
    props: { value: 0 },
  }),
  displayCase('progress-bar-full', {
    component: 'progressbar',
    props: { value: 100 },
  }),
  displayCase('progress-bar-tile', {
    component: 'progressbar',
    props: { variant: 'tile', value: 60 },
  }),
  displayCase('progress-bar-hide-value', {
    component: 'progressbar',
    props: { hideValue: true, value: 40 },
  }),
  displayCase('progress-bar-no-shadow', {
    component: 'progressbar',
    props: { shadow: false, value: 40 },
  }),
  displayCase('progress-bar-indeterminate', {
    component: 'progressbar',
    props: {},
  }),

  displayCase('counter-default', {
    component: 'counter',
    props: { value: 13 },
  }),
  displayCase('counter-small', {
    component: 'counter',
    props: { size: 'sm', value: 7 },
  }),
  displayCase('counter-large', {
    component: 'counter',
    props: { size: 'lg', value: 42 },
  }),
  displayCase('counter-xl', {
    component: 'counter',
    props: { size: 'xl', value: 8 },
  }),
  displayCase('counter-padded', {
    component: 'counter',
    props: { value: 32, minLength: 4 },
  }),
  displayCase('counter-zero', {
    component: 'counter',
    props: { value: 0 },
  }),
];

export const STAGES = ['frame', 'button', 'window', 'form', 'switch', 'menu', 'select', 'tabs', 'tooltip', 'slider', 'tree', 'primitives', 'toolbar', 'table', 'inputs', 'datepicker', 'display'];

export function casesFor(stage) {
  return CASES.filter((entry) => entry.stage === stage);
}
