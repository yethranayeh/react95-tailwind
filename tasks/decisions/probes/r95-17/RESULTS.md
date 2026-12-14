# R95-17 — `Select` interaction probe (popover placement, keyboard, touch, form value)

Real Chromium with real layout, driving the fork's own `Select` from `src/index`. This is the
verification `Select.spec.tsx` cannot do: jsdom has no `:popover-open`, no top layer, no
`getBoundingClientRect` that reflects CSS, no touch and no `position()`.

- Branch: `r95-17-select`
- Baseline commit before this probe: `00f84e6` (`docs(select): show Select and SelectNative with the fork's own components`)
- Repository `package.json` version: `0.0.0-development` (unreleased)
- Toolchain actually used: node v26.13.0, vite 5.4.21, playwright 1.66.0, Chromium 160.0.8195.19
  (the repository's pinned `playwright` browser, headless)

## What runs

```
$ node tasks/decisions/probes/r95-17/run.mjs
```

1. `vite build` with `vite.config.mjs`: root is the **repository root** (so `@tailwindcss/vite`
   scans `src/` and the component's classes paint; the same reason as
   `test/visual/fork/vite.config.mjs`), input is this directory's `index.html`, output goes to
   `$TMPDIR/r95-17-probe-out` — never into this directory.
2. `run.mjs` serves that build from a throwaway `127.0.0.1` port with `node:http`, then drives
   Chromium: one 800×600 context, and a second `hasTouch: true` context for the touch case.
3. One `PASS`/`FAIL` line per assertion, the measurements behind each one, and exit code 1 on any
   failure. Last line: `20/20 assertions PASS`.

The page (`index.html` + `main.jsx`) renders a real `<form id="probe-form">` holding two `Select`s,
both `width='240px'`, `defaultValue='win95'`, 14 options (32px rows): one anchored 16px from the
top-left, one 16px from the bottom-right, the latter with `name="edition"`. The consumer reset
(`styleReset` from `src/index`) is applied as a document-level `<style>`, as
`test/visual/fork/main.jsx` does.

## Measured numbers (800×600 viewport)

### 1. Bottom-right select — the flip

| | |
| --- | --- |
| trigger rect | x 548, y 552, 232×28 (right 780, bottom 580) |
| list rect | x 544, y 92, 238×454 (right 782, bottom 546) |
| `:popover-open` | `true` |
| computed `position` | `fixed` |
| `data-side` / `data-align` | **`top`** (flipped) / `start` |
| `--available-height` | **`538px`** (computed `max-height` is `538px`) |
| `--available-width` / `--anchor-width` | `784px` / `240px` |
| menu 14 options | `scrollHeight` 452, `clientHeight` 452 — nothing is clipped, the whole menu fits above the trigger |

Fully inside the viewport. The anchor is the *wrapper*, not the inner trigger: the wrapper starts
at x 544 / y 548 (the trigger rect starts 4px inside it), so the list's 546 bottom edge is the
wrapper's 548 top minus `sideOffset: 2`, and the 238px width is `--anchor-width` 240 minus the
default variant's 2px. Closing (second click on the trigger) leaves no `[role="listbox"]` in the
document and `aria-expanded="false"`.

### 2. Top-left select — no flip

| | |
| --- | --- |
| trigger rect | x 20, y 20, 232×28 |
| list rect | x 16, y 54, 238×454 (right 254, bottom 508) |
| `data-side` / `data-align` | **`bottom`** / `start` |
| `--available-height` | `538px` |

Inside the viewport, and 452px of menu fits in the 552px below the trigger, so the engine keeps
the requested side.

### 3. Keyboard: open, ArrowDown ×2, Enter

Value before: `win95` (index 4). Opening activates the selected option; two `ArrowDown` presses
reach index 6, `Enter` selects it.

| | |
| --- | --- |
| hidden input / displayed label | `winme` / `Windows Me` |
| listbox / `aria-expanded` | no listbox in the document / `false` |
| focus | the trigger (`DIV[role=button] "Windows Me"`) |

### 4. Escape

While open, focus is on the active option (`LI[role=option] "Windows Me"`) — the dropdown focuses
it on open. Escape closes and returns focus to the trigger (`DIV[role=button] "Windows Me"`), and
leaves no listbox in the document.

### 5. Outside mousedown

Reopened from the keyboard (focus moves into the list, so the trigger is *not* the focused element
when the outside mousedown lands — the assertion is not vacuous), then a real
`page.mouse.click(400, 300)` on the page body:

| | |
| --- | --- |
| listbox / `aria-expanded` | closed / `false` |
| focus after | `BODY` — **not** the trigger |
| value | unchanged at `winme` |

The handler's `preventDefault()` keeps the mousedown from moving focus anywhere; the focused option
unmounts and focus falls back to the document body.

### 6. Touch (`hasTouch: true` context)

Tap the top-left trigger's centre, then tap the second option's centre, with
`page.touchscreen.tap` (Chromium's synthesized mouse events after `touchend`, which is what the
component's `onMouseDown` / `onClick` paths actually receive):

| | |
| --- | --- |
| opened by tap | `data-side` `bottom` |
| second option | `Windows 2.0` |
| value after / label | **`win20`** / `Windows 2.0` |
| listbox / `aria-expanded` | closed / `false` |
| focus | the trigger (`DIV[role=button] "Windows 2.0"`) |

### 7. `FormData`

Read from the real form after the keyboard selection in the same document:

```
FormData entries: [["edition", "winme"]]
```

`form.get('edition')` is the string `"winme"` — the hidden `<input type="hidden" name="edition">`
that `Select` renders, at the selected value.

## Not covered

- **Chromium only.** No Firefox, no WebKit, no real device or OS-level touch; the touch case is
  synthetic CDP touch input, not a finger on glass.
- **One viewport size (800×600).** Only this height is proven to flip; the 538px available height
  is asserted to be a `px` value, not to equal a specific computation, and no assertion covers a
  viewport resize while the menu is open or the menu being capped by `max-h-[var(--available-height)]`
  (R95-7 measured the engine's own resize behaviour; this probe only proves the integration).
- **No pixels.** Nothing here compares against a baseline: the visual stage
  (`npm run check:visual`) owns how it looks; this probe owns where it goes, who has focus and what
  the form submits.
- **Other `Select` surfaces:** `variant="flat"`, `disabled`, `readOnly`, `menuMaxHeight`,
  `formatDisplay`, `SelectNative`, typeahead, `Tab`/`Shift+Tab`, `Home`/`End`/`Space`, the
  `onOpen`/`onClose`/`onChange` callbacks, and `open` as a controlled prop are all untested here —
  `Select.spec.tsx` covers the state logic of several of them in jsdom.
- **Nested scroll containers, zoom, RTL, `dvh`/safe-area insets, multiple menus open at once, focus
  trapping or `inert`:** untested.
- **No new dependency, no `node_modules`, no copied `dist` and no PNGs:** the build lands in
  `$TMPDIR`, and this directory holds only `index.html`, `main.jsx`, `vite.config.mjs`, `run.mjs`
  and this file.

## Note

`run.mjs` prints `[DEP0205] module.register() is deprecated` — Node's warning about how vite loads
the config, not about this probe. It is harmless and does not affect the assertions.
