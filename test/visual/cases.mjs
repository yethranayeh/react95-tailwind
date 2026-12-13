// The shared case list for the R95-8 comparison. Plain data, no React: both fixtures
// import it, and a shared module importing react would pull the wrong React tree into
// one side.
//
// Props are passed verbatim to Frame (stage `frame`) or Button (stage `button`).
// `text` is the cell's label. `focus` means the case is captured with the subject
// focused. `form` means the button is rendered inside a <form>.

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
];

export const STAGES = ['frame', 'button'];

export function casesFor(stage) {
  return CASES.filter((entry) => entry.stage === stage);
}
