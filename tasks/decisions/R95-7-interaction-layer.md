# R95-7 Interaction layer and popup positioning — decision record

Date 2026-12-13. Research task R95-7. This record is a recommendation only. Nothing here is
adopted; the choice of dependency stays open until the owner decides.

## Scope

**What this decides:** which dependency supplies tethering, edge collision and browser fallbacks
for popups, and which interaction layer each affected component uses. **What it does not
decide:** the component ports (R95-17, R95-18, R95-21, R95-22, R95-24, R95-25), the DatePicker
stability decision, the optional popup Menu (R95-31), and release gating.

Settled boundaries carried from the task:

- Tethering, edge collision and browser fallbacks are delegated to a dependency; no custom
  positioning code of our own.
- No parallel `@supports` path for the CSS anchor path, and no Firefox 147 floor.
- No zero-dependency promise.
- MenuList keeps its hand-written keyboard model (R95-13).
- Window stays consumer-owned (R95-20).
- Tooltip behaviour stays hand-written (R95-22); its positioning follows the same dependency rule
  as every other popup.
- The popup Menu stays optional (R95-31).
- Select is tested on touch.
- Direct popover use is in manual mode, with explicit dismissal.
- If anchors were used directly, `anchor-name` and `position-anchor` would be set explicitly. We
  do not use them directly.

## Method

Two probes, each in a temporary fixture outside the repository:
`/private/var/folders/yb/znlqj18n7236xtksw69350l40000gn/T/opencode/r95-7-probe/ui-sdk` and
`.../r95-7-probe/radix`. Both drive a real headless Google Chrome through `playwright-core`; no
browser was downloaded, and no candidate dependency was added to this library.

Versions: Node 26.13.0, npm 11.20.0, Chrome 159.0.8154.58 on macOS arm64, Vite 8.4.2 (rolldown,
oxc minifier), playwright-core 1.66.0, React and React DOM 19.3.1, `@ui-sdk/react` and
`@ui-sdk/core` 0.1.0-beta.25 pinned exact, `@radix-ui/react-popover` 1.3.4,
`@radix-ui/react-select` 2.4.4.

**Limitation.** Only Chromium was executed; Safari and Firefox were not run. The JavaScript
fallback was exercised by stubbing `CSS.supports` so the CSS anchor path reports unsupported —
that tests our fallback branch, not another engine. Cross-engine verification belongs to R95-8.

## Candidates

| Candidate | Licence and dependencies | Exported surface | Size on disk | What was established |
| --- | --- | --- | --- | --- |
| `@ui-sdk/react` + `@ui-sdk/core` 0.1.0-beta.25 | Apache-2.0; zero dependencies | 69 and 71 export subpaths; no root export from `@ui-sdk/react`; no `NOTICE` file ships | 3.72 MB and 7.06 MB unpacked, including bundled docs; 468 KB and 2.7 MB of that is `.d.ts` | Places correctly at the edge; JS fallback byte-identical |
| Radix popover 1.3.4 / select 2.4.4 | MIT; 15 and 19 direct dependencies, 33 unique transitive packages for the pair, 40 in the production tree, max depth 6 | Standard component exports; `@floating-ui/*` inlined in the bundle | 192 KB popover, 160 KB popper, 508 KB select, plus `@floating-ui` 240 + 196 + 84 + 108 KB | Places correctly; portals and a focus scope come with it |
| Platform primitives | None | Popover API, CSS anchor positioning | Not measured | Popover API is Baseline 2025; anchor positioning is not dependable at current support |

Popover API is Baseline 2025, but CSS anchor positioning is only partial in Chrome 125+, Firefox
147+ and Safari 26.0 — `position-visibility` values are missing, and Firefox also cannot animate
`anchor()` or `anchor-size()`. Only Safari 27 is full. caniuse, 2026-12, puts 82.4% of usage on
partial support and 5.55% on full.

`@ui-sdk/core` has no dependency at all. Its placement engine is local code,
`dist/foundation/platform/position.js`, 21.7 KB before minification, built on
`getBoundingClientRect`, `requestAnimationFrame` and `ResizeObserver`. There is no `@floating-ui`
anywhere in the package.

## The probe: popup at a viewport edge

**SDK.** Viewport 800x600, trigger fixed at right 8 / bottom 8, rect x 680.48 y 560 w 111.52 h 32
(right 792, bottom 592). Content 240x254 requested at `side="bottom" align="start"`: it flipped,
`data-side="top"`, rect x 552 y 302 right 792 bottom 556 — fully inside. Computed
`position: fixed`, `--available-height: 548px`, `max-height: 548px`, `overflow-y: auto`,
`popover="manual"`, `:popover-open` true. Resized to 400x300 while open: rect x 152 y 8 w 240
h 248, still inside, still `data-side="top"`, and `--available-height: 248px`.

**SDK fallback.** With `CSS.supports` stubbed to reject the anchor features, the geometry is
identical — inline `inset: 302px auto auto 552px` — and the screenshot is byte-identical (md5
`bab4b0c5537bd731d7dabba85f1e249d`).

**Radix.** Same 800x600 edge, trigger 100x32 at right 792 / bottom 592, content 240x180 requested
`side="bottom" align="start"`: flipped, `data-side="top"`, rect left 560 top 380 right 800 bottom
560, fully inside. floating-ui's shift moved it 132 px left while `data-align` still reported
`start`; the wrapper is `position: fixed; transform: translate(560px, 380px)` and
`--radix-popper-available-height: 560px`. Resize to 400x300: left 160 top 80 right 400 bottom 260.

Both candidates place a control correctly at a viewport edge. The platform alone cannot be relied
on at current support levels, and a parallel `@supports` path is out of bounds.

## Focus, dismissal, typeahead and touch

**Opening focus.** For keyboard and mouse, both put focus on the first focusable element. On
touch, the SDK focuses the content itself, while Radix focuses the first focusable element.

**Dismissal and focus return.**

- SDK: focus returns to the trigger on Escape (`escape-key`), outside press (`outside-press`) and
  trigger toggle (`trigger-press`). Tab out closes with `focus-out`, and focus stays where the user
  put it. Content unmounts on close in all four cases.
- Radix: focus returns to the trigger on Escape. An outside press closes, but focus goes to the
  pressed element, not the trigger. Tab never leaves the content — the focus scope loops, and Tab
  is prevented when nothing inside is tabbable — so its focus-out path is unreachable by keyboard.
  Content unmounts on close.

**Typeahead (Select).** In the SDK, typing moves to the next match after the current highlight:
with React highlighted, `r` goes to Remix and the buffer `re` stays on Remix. Our
`useSelectState` searches from the first match and has a cycle-first-letter mode, so this is a
behaviour change, not an equivalent replacement.

**SDK Select on touch.** A tap opens and focus goes to the listbox, with no keyboard. A tap
selects and closes, and focus returns to the trigger. The keyboard path is identical on desktop,
and no library console messages appeared in any run. There is no `aria-activedescendant` by
default — options take real focus, and `virtualFocus` opts into the other model.

**Radix Select on touch.** A tap opens, a tap selects, the value and `FormData` are correct, and
focus goes to the trigger. But Select is always modal: body scroll lock, `pointer-events: none`,
`aria-hidden` on page siblings including the trigger, an injected head style, two focus guards and
a per-instance style inside the content. Popover is non-modal by default, modal only on request.

**Two defects in the beta.**

- A closed `SelectContent` never unmounts: it stays `hidden`, `display: none`, zero rect. Explicit
  `keepMounted={false}` changes nothing, while `PopoverContent` does unmount.
- `@ui-sdk/react` has no root export, so its 69 subpaths are the entire surface.

**DOM and layering.** The SDK renders the open content in place — ancestor chain `div#root < body` —
with `document.body` children unchanged, and only promotes it to the top layer with
`popover="manual"`, so there is no portal and no extra body element. Radix mounts
`body > div[data-radix-popper-content-wrapper]` in addition to two
`span[data-radix-focus-guard][tabindex="0"]`, with the wrapper `position: fixed` and
transform-placed, and its Select additionally applies the modal side effects already listed.
In-place rendering means descendant selectors and spacing utilities written against the trigger's
parent also match the open panel, which the popover docs recommend guarding with
`& > :not([popover])`.

## API fit per component

| Component | Fit against our contract |
| --- | --- |
| Select | Values are generic (`itemToValue`, `itemToLabel`, `isItemEqualToValue`) and `name`/`form`/`disabled`/`readOnly`/`placeholder`/`required` exist. But typeahead semantics differ, the closed content never unmounts, and our contract is a generic `T` with `SelectChangeEvent.target.value: T` and a 711-line spec. A real option, not a drop-in. |
| Slider | `number \| number[]`, a native `input[type=range]` per thumb, `aria-valuetext` from `format`; no marks or ticks at all. `PageDown` from 0 stayed at 0 in the probe, and RTL is not handled (`ArrowRight` went 50 → 40 in `dir=rtl`). Ours has marks, `step: null` snap-to-mark and its own pointer model. |
| Tabs | Roving tabindex, `aria-selected`, `aria-controls`, manual and automatic activation, horizontal and vertical. No multi-row or wrapping support; the key map is single-axis. Our contract includes `rows` and moves the selected row to the bottom. |
| TreeView | `expanded`/`onExpandedChange`, `value`/`onValueChange`, `mode`, `activation`, disabled nodes, complete ARIA (`aria-level`, `aria-posinset`, `aria-setsize`, one tab stop). Ids are `string` only, while our public API is `TreeLeaf<T>` with a generic id. |
| DatePicker | Calendar takes and returns ISO strings only (`ISODate` = `"YYYY-MM-DD"`, `ISOMonth` = `"YYYY-MM"`), never `Date`. `weekStartsOn`, `weekdayFormat`, `monthFormat`, `locale`, `timeZone`, `months`, `pageBy`, `unavailable` all exist. Formatting and week start come from `Intl` (through `@ui-sdk/core`'s `foundation/date`), so output depends on runtime ICU data. A childless `<Calendar>` renders a full `role="grid"` table with localised column headers and `aria-label="Friday, October 16, 2026"` on the selected cell. No custom-calendar prop; composition is through Calendar parts. Our contract: `date` is a full ISO timestamp used only as a mount-time initializer, parsed as UTC, `onAccept` emits `YYYY-MM-DD`; months are a hardcoded English array, weeks are Sunday-first, and `Intl` is not used. |
| Toolbar | `role="toolbar"`, `aria-orientation`, roving focus, disabled items focusable with `aria-disabled`. Ours is a plain flex `div` with no role and no navigation. |
| MenuList / Tooltip | MenuList still has no keyboard model (`// TODO keyboard controls`). Tooltip is pure absolute CSS with no flip, no role and no `aria-describedby`. |

## Cost

All figures minified, with React, React DOM and jsx-runtime external, gzip level 9.

| Bundle | Raw | Gzip | Notes |
| --- | --- | --- | --- |
| `position` from the `@ui-sdk/core` root | 18,897 B | 6,533 B | 6 modules, no unrelated code |
| SDK popover, core inlined | 148,198 B | 45,866 B | |
| SDK popover, core external | 21,701 B | 7,445 B | |
| SDK Select family, core inlined | 208,853 B | 63,137 B | |
| SDK Select family, core external | 28,773 B | 9,470 B | |
| Radix popover | 88,651 B | 26,737 B | |
| Radix Select family | 124,304 B | 35,957 B | |

Roughly 85% of an SDK component bundle is `@ui-sdk/core`. `@ui-sdk/react` has no root import —
the build fails without one — so there is no single entry to tree-shake against. These builds
used Vite 8's oxc minifier, so they are not directly comparable with esbuild figures.

Installed sizes: `@ui-sdk/react` 4.1 MB and `@ui-sdk/core` 8.6 MB (mostly docs and `.d.ts`);
Radix popover 192 KB, popper 160 KB, select 508 KB, plus `@floating-ui` 240, 196, 84 and 108 KB.

**CSS.** The SDK components inject two small `<style>` tags at runtime — a popover box reset and
a `[hidden]` rule — regardless of imports. `web.css` is what sets
`max-height: var(--available-height)` and `overflow-y: auto`. Without it, a 24-item list at
400x300 is 624 px tall and starts 357 px above the viewport. `position()` alone needs no CSS at
all: it writes `position: fixed` and the geometry inline.

## How this differs from the 2026-12-12 analyses

The 2026-12-12 analyses favoured `@ui-sdk/react` (candidate `0.1.0-beta.25`) as the interaction
layer. These probes support that for popup placement, the layer and dismissal model and the
Calendar grid, but not for replacing Select, Tabs, Slider or TreeView, for the contract reasons in
the table that follows: typeahead semantics and the never-unmount defect, no multi-row tabs, no
marks on the slider, string-only tree ids. Adoption is still the owner's decision.

## Decision per surface

| # | Surface | Recommendation | Why | What rejects the alternative |
| --- | --- | --- | --- | --- |
| 1 | Tethering, edge collision, browser fallback | `@ui-sdk/core`'s `position`, pinned `0.1.0-beta.25` | Flips and clamps at the edge; identical geometry on the JS fallback; 6.5 KB gzip with no CSS; zero dependencies; no portal | Radix: portals, 33 packages, focus trap for the same job. Platform-only: partial support, and no parallel `@supports` path is allowed |
| 2 | Popup layer and dismissal | Manual popover mode (`popover="manual"` plus `showPopover()` where available, with the package's documented body fallback, not exercised here) and explicit, reason-carrying dismissal | No portal and no focus trap | A portal or focus-scope layer would fight both our DOM and the consumer's |
| 3 | Select | Keep `useSelectState` and its hand-written keyboard and typeahead model; replace the inline `translateY(100%)` dropdown with `position()` and explicit dismissal | The dropdown is the only part that needs placement | For 1.0: SDK Select (typeahead semantics change, never-unmount defect) and Radix Select (always modal, scroll lock and `aria-hidden` on siblings, item-aligned sizing) |
| 4 | Tooltip | Keep the hand-written behaviour (delays, listeners, callbacks) and add `position()` for placement plus the missing `role`/`aria-describedby` | Only placement is missing | Radix: `role="dialog"`-shaped roles, focus guards |
| 5 | Tabs | Hand-written roving tabindex, arrows, Home/End, `aria-controls`/`aria-labelledby` | Small and already specified | SDK Tabs (no multi-row) and Radix (no benefit for a dependency) |
| 6 | Slider | Hand-written; keep marks, `step: null`, pointer and keyboard code | The SDK cannot express marks | SDK Slider (no marks, native range input) and Radix |
| 7 | TreeView | Hand-written keyboard model for 1.0, keeping `TreeLeaf<T>`; SDK Tree is the fallback for a future major, once a string-key adapter can preserve the public API | Adopting SDK Tree now would force string ids | SDK Tree today (generic id lost) |
| 8 | DatePicker | Adopt `@ui-sdk/react/calendar` for the grid; keep `DatePicker__UNSTABLE`, the inline Window, the OK/Cancel and the ISO boundary | ISO-string values, `Intl` week start and formatting, full grid ARIA, controlled month | Hand-writing grid ARIA and localisation is the larger cost |
| 9 | Toolbar | Unchanged for R95-12: plain flex `div`, no role | Out of scope here | If a role is added later, roving focus is a small local addition |
| 10 | MenuList and the optional popup Menu | MenuList keeps its hand-written model; R95-31 is feasible with the SDK popover semantics but stays deferred | Sequencing, not capability | — |

Row 8 has a condition: R95-25 measures the calendar wrapper's own bundle cost before the
dependency is added. The wrapper-only cost was not measured; the comparable popover and select
wrappers were 7.4 and 9.5 KB gzip.

## What was implemented

Nothing. This record adds no source code and no dependency to `package.json` or the lockfile.
Adoption is the owner's decision, and the probes establish that no shared portal or focus
framework is needed.

The only shared piece the probes justify is a thin `position()` wrapper — a few lines around
`position` plus explicit dismissal. The first consuming task (R95-17) should add it rather than a
speculative common module. If the owner approves `@ui-sdk/core`: pin it exactly, keep vendor types
internal (no `@ui-sdk/*` types in our public API), and re-check the beta on every upgrade.

## Risks and open questions

- Beta churn: 22 releases in about a month, `0.1.0-beta.25` published 2026-12-10.
- Replacement risk is low: the whole dependency surface is one thin wrapper around `position`
  (plus `bindLayer`), so replacing the engine later is a single file; Calendar is a single
  component; no `@ui-sdk/*` type appears in the public API.
- No `NOTICE` file ships. Apache-2.0 obligations apply if source is copied; we do not copy source.
- Peer floor `@types/react >= 19.2.10`.
- Runtime CSS injection if components are used; `SelectContent` never unmounts; no root import
  from `@ui-sdk/react`.
- Calendar output depends on runtime ICU data.
- Only Chromium was tested.

Decisions for the owner:

| # | Question | Recommendation |
| --- | --- | --- |
| 1 | Approve `@ui-sdk/core` as the single pinned interaction dependency for placement and layering? | Yes |
| 2 | Approve Calendar for DatePicker now, or defer to R95-25? | Adopt now, conditioned on R95-25 measuring the wrapper cost first |
| 3 | Accept a beta as a runtime dependency for 1.0 (R95-29)? | Yes, pinned exact, re-checked on each upgrade |
| 4 | May TreeView adopt SDK Tree after 1.0, once a string-key adapter preserves `TreeLeaf<T>`? | Yes, for a future major |

## Evidence

- The probes ran from temporary fixtures outside the repository; those directories are transient.
  Their committed copy — scripts, `RESULTS.md` and screenshots (`ui-sdk/edge.png`,
  `ui-sdk/edge-no-anchor.png`, `ui-sdk/r2-tall-with.png`, `ui-sdk/r2-tall-none.png`,
  `radix/edge.png`) — is `tasks/decisions/probes/r95-7/`.
- SDK suite: `probe.mjs` has 89 assertions, 88 pass — the failure is the closed-Select-unmount
  assertion; `round2.mjs` has 61 assertions, 60 pass — the same defect, with explicit
  `keepMounted={false}`; `bundle.mjs` reports two bundle sizes and one intentional build failure
  for the missing root export.
- Radix suite: 59 of 59 pass.
- Re-run with `./run.sh` in a copy of a probe directory: copy it to a temporary location before
  `npm install`, because installing inside the repository would create a nested `node_modules`.
  The run logs are regenerated by `run.sh` and are not committed.
- The fixtures were outside the repository. Nothing was installed into this library.
