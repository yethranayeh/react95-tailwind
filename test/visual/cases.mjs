// The shared case list for the R95-8 comparison. Plain data, no React: both fixtures
// import it, and a shared module importing react would pull the wrong React tree into
// one side.
//
// Props are passed verbatim to Frame (stage `frame`) or Button (stage `button`).
// `text` is the cell's label. `focus` means the case is captured with the subject
// focused. `form` means the button is rendered inside a <form>.
//
// `subject` names the element inside the cell that carries `data-subject`, which is
// the element all four surfaces read (probe, DOM tree, aria snapshot, pixel cell). For
// the Frame and Button stages it is the stage's own component; for the Window stage it
// is one part of the composed Window, because the case renders a tree and the surface
// under test can be the window, its header, a button inside the header, or its content.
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
];

export const STAGES = ['frame', 'button', 'window'];

export function casesFor(stage) {
  return CASES.filter((entry) => entry.stage === stage);
}
