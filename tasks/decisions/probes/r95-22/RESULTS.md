# R95-22 — `Tooltip` browser probe (placements, flips, scroll, delays, Escape, trigger/aria)

Real Chromium with real layout, driving the fork's own `Tooltip` from `src/index`. This is the
verification `Tooltip.spec.tsx` cannot do: jsdom has no layout, no `position: fixed` rects, no
`@ui-sdk/core` placement, and mocks the positioning engine.

- Branch: `r95-22-tooltip`
- Fix commit probed: `912965d` (`fix(tooltip): let the engine own the shown placement`)
- Toolchain actually used: node v26.13.0, vite 5.4.21, playwright 1.66.0, Chromium 160.0.8195.19
  (the repository's pinned `playwright` browser, headless)
- Viewport: 800×600

## Result

```
$ node tasks/decisions/probes/r95-22/run.mjs
```

Exit code **0**, last line **`54/54 assertions PASS`**.

### Defect the first run found (fixed by `912965d`)

Before the fix, the first run exited 1 with 40/54 assertions passing. `Tooltip` applied its old
static placement classes — including `transform: translate(...)` — to the tip even while shown,
while `position()` also placed it; the static transform shifted the rendered rect a second time
on top of the engine's placement. The top tip measured a **40px** gap (4px + 36px height) and a
centre offset of **−28.9px** (half of the 57.08px width) instead of a 4px gap and 0; `flip-top`
wrote `data-side="bottom"` but rendered at `y = −4` (off-screen) and `flip-left` wrote
`data-side="right"` but rendered at `x = −27.42`. `912965d` applies the four static placement
class sets only while the tip is hidden, leaving the engine's inline `position: fixed` and inset
un-offset when shown. All assertions now pass.

## What runs

1. `vite build` with `vite.config.mjs`: root is the repository root (so `@tailwindcss/vite` scans
   `src/`), input is this directory's `index.html`, output goes to `$TMPDIR/r95-22-probe-out` —
   never into this directory.
2. `run.mjs` serves that build from a throwaway `127.0.0.1` port with `node:http` and drives
   Chromium in one 800×600 context, asserting with `waitForFunction`/`evaluate` and bounded waits.
3. One `PASS`/`FAIL` line per assertion and the measurements behind it; exit code 1 on any
   failure.

The page (`index.html` + `main.jsx`) renders, in non-overlapping absolute boxes:

1. `plain` — `Tooltip` around `<span>Plain content</span>` (no focusable child: the wrapper is
   the trigger);
2. `plain-focusable` — `Tooltip` around `<span tabindex="0">` (the span itself matches the
   component's focusable-child rule and becomes the trigger, not the wrapper);
3. `button` — `Tooltip` around `<button id="tooltip-button">`, followed by `#after-button`;
4. `timing` — `enterDelay={250}` / `leaveDelay={200}` around `<button id="timing-button">`;
5. `place-top` / `place-bottom` / `place-left` / `place-right` — one per `position`, `enterDelay={0}`;
6. `flip-top` at `top: 4px` (requests `top`) and `flip-left` at `left: 4px` (requests `left`);
7. `scroll-container` — trigger inside a 160×110 `overflow: auto` box; `scroll-window` — trigger at
   `top: 500px` on a 1400px-tall document;
8. a 1400px spacer for window scrolling.

`styleReset` is applied as a document-level `<style>`, as the consumer contract requires.

## Assertions

| Area | Count | Result |
| --- | --- | --- |
| plain trigger | 5 | wrapper `tabindex="0"`; `aria-describedby` = tip id `_r_0_`; tip `role="tooltip"` `#_r_0_`; Tab from page start focuses the wrapper; focus shows tip at `x 32 y 50 64.34×36` |
| plain-focusable | 4 | wrapper has no `tabindex`/`aria-describedby`; span child carries `aria-describedby` = `_r_1_`; focusing the span shows tip at `x 205 y 50 137.06×36` |
| button child | 6 | wrapper has no `tabindex`/`aria-describedby`; button carries `aria-describedby` = `_r_2_`; Tab from the preceding span lands on `#tooltip-button` (not the wrapper) and shows tip at `x 425 y 50 74.53×36`; next Tab lands on `#after-button` |
| placements | 20 | 5 per side: `data-side`, `position: fixed`, 4px gap, centring within 1px, inside viewport — all PASS |
| flips | 4 | `flip-top` → `data-side="bottom"`, inside viewport; `flip-left` → `data-side="right"`, inside viewport |
| scroll container | 3 | anchor moved −25px with `scrollTop = 25`; tip keeps 4px gap and −0.47px centring; Escape hides |
| window scroll | 4 | `scrollY = 80`, anchor moved −80px; tip keeps gap/centring; scrolling back re-aligns; Escape hides |
| delays (250 / 200ms) | 4 | hidden at 103ms; shown at 270ms; still shown at 104ms of leave; hidden at 217ms |
| Escape | 2 | pending open cancelled (hidden at 370ms, past enterDelay 250); shown tip hidden immediately in 3ms (< leaveDelay 200) |
| cleanup / console | 2 | 0 visible tips at end; 0 page errors, console errors or warnings |
| **Total** | **54** | **54/54 PASS** |

## Measured numbers (800×600 viewport)

### Placements

| Side | anchor rect | tip rect | `data-side` | computed `position` | gap | cross-axis centre offset | `--available-height` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| top | x 120 y 260 21.81×24 (right 141.81, bottom 284) | x 102 y 220 57.08×36 (right 159.08, bottom 256) | `top` | `fixed` | 4 | −0.37 | 248px |
| bottom | x 300 y 260 46.53×24 (right 346.53, bottom 284) | x 285 y 288 77.44×36 (right 362.44, bottom 324) | `bottom` | `fixed` | 4 | 0.46 | 304px |
| left | x 480 y 300 20.36×24 (right 500.36, bottom 324) | x 418.92 y 294 57.08×36 (right 476, bottom 330) | `left` | `fixed` | 4 | 0 | 584px |
| right | x 650 y 300 29.08×24 (right 679.08, bottom 324) | x 683 y 294 65.8×36 (right 748.8, bottom 330) | `right` | `fixed` | 3.92 | 0 | 584px |

### Flips

| Probe | requested | anchor rect | tip rect | `data-side` | inside 800×600 |
| --- | --- | --- | --- | --- | --- |
| flip-top | `top` | x 300 y 4 43.63×24 (right 343.63, bottom 28) | x 282 y 32 78.89×36 (right 360.89, bottom 68) | `bottom` | yes |
| flip-left | `left` | x 4 y 430 42.16×24 (right 46.16, bottom 454) | x 50 y 424 77.42×36 (right 127.42, bottom 460) | `right` | yes |

### Scroll repositioning

| Phase | anchor rect | tip rect | gap | cross-axis offset |
| --- | --- | --- | --- | --- |
| container before (`scrollTop 0`) | x 610 y 420 39.27×24 | x 581 y 380 96.34×36 | 4 | −0.47 |
| container after (`scrollTop 25`) | x 610 y 395 39.27×24 | x 581 y 355 96.34×36 | 4 | −0.47 |
| window before (`scrollY 0`) | x 300 y 500 58.16×24 | x 285 y 460 89.08×36 | 4 | 0.46 |
| window after (`scrollY 80`) | x 300 y 420 58.16×24 | x 285 y 380 89.08×36 | 4 | 0.46 |
| window back (`scrollY 0`) | x 300 y 500 58.16×24 | x 285 y 460 89.08×36 | 4 | 0.46 |

### Delays and Escape (`enterDelay 250`, `leaveDelay 200`)

| Observation | Measured |
| --- | --- |
| timing button rect | x 640 y 90 43.63×24 |
| tip at ~half enterDelay | hidden at 103ms |
| tip shown after enterDelay | visible at 270ms |
| tip at ~half leaveDelay | still visible at 104ms |
| tip hidden after leaveDelay | hidden at 217ms |
| Escape at 60ms of a pending open | still hidden at 370ms (past enterDelay) |
| Escape on a shown tip | hidden immediately, 3ms after the key press |

## Trigger and ARIA wiring

| Probe | wrapper | child |
| --- | --- | --- |
| plain | `tabindex="0"`, `aria-describedby="_r_0_"` | none; tip `role="tooltip"` `#_r_0_` |
| plain-focusable | no `tabindex`, no `aria-describedby` | `SPAN[tabindex="0"]` with `aria-describedby="_r_1_"`; tip `#_r_1_` |
| button | no `tabindex`, no `aria-describedby` | `BUTTON` with `aria-describedby="_r_2_"`; tip `#_r_2_` |

Tab order from the preceding focusable span: `#tooltip-button` then `#after-button`, never the
wrapper.

## Not covered

- Chromium only; one viewport size (800×600).
- Resize while open, RTL, zoom, nested transforms, multiple open tooltips, `disableFocusListener`,
  `disableMouseListener`, `onOpen`/`onClose` callbacks, and custom `id`/`role` are not asserted
  here.
- No pixels: this probe measures placement, not painting.
- Nothing here is imported by the library; the committed directory holds source only and the build
  lands in `$TMPDIR`.

## Note

`run.mjs` prints `[DEP0205] module.register() is deprecated` — Node's warning about how vite loads
the config, not about this probe.
