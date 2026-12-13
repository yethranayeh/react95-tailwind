# @ui-sdk/react 0.1.0-beta.25 — interaction probe for react95-tailwind

Real Chrome (Playwright `playwright-core` + the system Google Chrome, headless), real layout, 800×600
and 400×300 viewports, a touch-emulating context. Every number below is printed by `probe.mjs`; the
full run log is `run.log`.

Run it with `./run.sh`. Exit status is `1` when an assertion fails, by design.

---

## 1. Environment and install

```
$ node -v
v26.13.0
$ npm -v
11.20.0
```

Installed with `--save-exact`, no ranges:

```
$ npm ls react react-dom @ui-sdk/react @ui-sdk/core --depth=0
ui-sdk@1.0.0 /private/var/folders/yb/znlqj18n7236xtksw69350l40000gn/T/opencode/r95-7-probe/ui-sdk
├── @ui-sdk/core@0.1.0-beta.25
├── @ui-sdk/react@0.1.0-beta.25
├── react-dom@19.3.1
└── react@19.3.1
```

Toolchain actually resolved (needed for the bundle numbers in §8): vite 8.4.2 (rolldown-based),
playwright-core 1.66.0, @vitejs/plugin-react 6.3.1, typescript 7.0.2.

```
$ du -sh node_modules/@ui-sdk/react node_modules/@ui-sdk/core
4.1M	node_modules/@ui-sdk/react
8.6M	node_modules/@ui-sdk/core
```

| package | `dependencies` | `peerDependencies` | package.json `files` | export subpaths | root export |
| --- | --- | --- | --- | --- | --- |
| `@ui-sdk/react` | 0 | `react >=19`, `react-dom >=19`, `@ui-sdk/core ^0.1.0-beta.25`, `@types/react >=19.2.10` (optional) | `dist`, `docs` | 69 | **none** |
| `@ui-sdk/core` | 0 | none | `dist`, `docs`, `skills` | 71 | yes (`"."`) |

The package ships its own docs (`docs/llms.txt`, `docs/core.md`, `docs/popups.md`,
`docs/components/*.md`, ~18k lines) and its own `.d.ts` per entry. All API names below were read from
those, not guessed.

Other entries that exist and may matter for a component library, outside this brief's scope:
`@ui-sdk/core/gesture` (`createVelocityTracker`, `projectDistance`, `rubberBand`, `sectorOf`,
`solveSpring`), `@ui-sdk/core/testing` (`mount`, `partAttrs`, `checkPattern`, `settle`),
`@ui-sdk/core/renderer`, and `@ui-sdk/core/web.css` + `layer.css`.

---

## 2. Probe A — popover at a viewport edge (required demonstration)

Fixture: 800×600, `PopoverTrigger` at `position: fixed; right: 8px; bottom: 8px`,
`<PopoverContent id="a-content" side="bottom" align="start">` with `width: 240px` and 8 list items.
`@ui-sdk/core/layer.css` + `web.css` imported as the docs' Installation page instructs.

Raw numbers:

```
trigger rect        {x:680.484375, y:560, width:111.515625, height:32, top:560, right:792, bottom:592, left:680.484375}
window.innerWidth   800
window.innerHeight  600
content rect        {x:552, y:302, width:240, height:254, top:302, right:792, bottom:556, left:552}
fully inside         yes  (552 ≥ 0, 302 ≥ 0, 792 ≤ 800, 556 ≤ 600)
data-side           "top"      ← requested "bottom", flipped
data-align          "start"
computed position   "fixed"
--available-height  548px
--available-width   784px
--anchor-width      111.515625px
--transform-origin  128px 258px
max-height          548px   (from web.css: max-height: var(--available-height))
overflow-y          auto
popover attribute   "manual"
:popover-open       true
```

The trigger's own box is 8px from the right and bottom edges (right 792 of 800, bottom 592 of 600).
The 240×254 panel was flipped to `side=top` and sits at `top:302 → bottom:556`, i.e. 8px of clear
space at the right edge and 4px above the trigger. Nothing is clipped.

Screenshot: `edge.png` (800×600). The panel is visibly above the trigger, flush to the right edge.

**Where the content lives in the DOM**

```
ancestor chain:  div[id="root"] < body < html[lang="en"]
document.body children before: {count: 2, tags: ["div", "script"]}
document.body children after:  ["div", "script"]        ← unchanged
```

So there is **no portal**: the content is a normal child of the React tree and is only promoted to
the top layer with `popover="manual"` + `showPopover()`. `content.matches(':popover-open')` returns
`true`. Any selector the caller writes against the trigger's parent (e.g. `& > *`, `space-y-*`,
`:first-child`) also matches the open panel — the shipped `popups.md` says so explicitly and
recommends `& > :not([popover])`.

**How it is positioned (this matters more than it looks)**

The inline style of the content is:

```css
position: fixed;
inset: round(anchor(bottom), 1px) auto auto round(min(max(0px + anchor(left), min(8px, anchor(right))), max(100% - 248px, -240px + anchor(left))), 1px);
margin: 4px 0px 8px;
position-anchor: --ui-anchor-1;
position-try-fallbacks: flip-y;
position-visibility: always;
--available-height: 548px; --available-width: 784px; --anchor-width: 111.515625px; --anchor-height: 32px;
--transform-origin: 128px 258px; --arrow-offset: 183px;
```

The flip and shift are done by **CSS anchor positioning** (`anchor()`, `position-anchor`,
`position-try-fallbacks: flip-y`, `position-visibility: always`), not by JavaScript writing `left`/`top`.
`data-side`/`data-align` are reported by the library either way. `@ui-sdk/core/dist/foundation/platform/anchoring.js`
feature-tests this with `CSS.supports("position-anchor: --a")` etc.

**Resize while open (follow behaviour)**

```
after page.setViewportSize({width:400, height:300}), 400ms:
innerWidth/innerHeight  400x300
content rect            {x:152, y:8, width:240, height:248, top:8, right:392, bottom:256, left:152}
fully inside            yes
data-side               "top"      (unchanged)
--available-height      248px
max-height              248px
```

It follows the resize without a re-open: the panel moved to `top:8`, was capped at
`max-height: 248px` = `--available-height`, kept itself inside 400×300, and `data-side` stayed `top`.
Height dropped 254 → 248 because of that cap, so the list scrolls instead of being clipped.

**Probe A2 (supplementary, not in the brief): the same edge case with CSS anchor positioning disabled**

`CSS.supports` is stubbed in an init script so that `position-anchor`, `position-try-*` and
`position-visibility` report unsupported, forcing the JavaScript fallback:

```
content rect   {x:552, y:302, width:240, height:254, top:302, right:792, bottom:556, left:552}   ← identical
data-side      "top"
inline style   position: fixed; inset: 302px auto auto 552px; margin: 0px;
               --available-height: 548px; --available-width: 784px; --anchor-width: 111.515625px;
               --anchor-height: 32px; --transform-origin: 128px 258px; --arrow-offset: 183px;
```

Identical geometry from resolved pixel `inset`, so the library does not silently depend on Chrome's
anchor positioning. Screenshot: `edge-no-anchor.png` — byte-identical to `edge.png`
(md5 `bab4b0c5537bd731d7dabba85f1e249d`), which is the strongest form of "same result".

---

## 3. Probe B — focus and dismissal

`document.activeElement` at each step, with its tag and attributes:

| step | active element |
| --- | --- |
| before opening | `body` (no attributes) |
| immediately after opening (Enter on the trigger) | `input#b-input` with `aria-label="Note"` — inside the content, first focusable |
| after `Escape` | `button#b-trigger`, `data-slot="popover-trigger"`, `aria-haspopup="dialog"`, `aria-expanded="false"`, `data-closed=""` |
| after an outside press at (400,400) | `button#b-trigger` (same attributes) |
| after a second press on the trigger | `button#b-trigger` |
| after Tab out | `button#b-after` — the next tabbable on the page; focus is not pulled back |

`onOpenChange` reasons, verbatim:

| dismissal | closes? | reason |
| --- | --- | --- |
| `Escape` | yes, content unmounted | `"escape-key"` |
| outside press | yes | `"outside-press"` |
| second press on the trigger | yes | `"trigger-press"` |
| focus moving to another element (Tab out) | yes (`focus-out`), and focus stays where the user put it | `"focus-out"` |

The `Popover` unmounted its content on close in all four cases (unlike `Select`, see §5). Tab needed
**two** presses from the first focusable inside the panel (`input#b-input` → `button#b-inside` →
`button#b-after`); the popover closed on the press that actually left it, not before.

Full reason union declared in `@ui-sdk/core/dist/components/popover/popover.d.ts`:

```ts
type PopoverOpenChangeReason = "trigger-press" | "trigger-hover" | "outside-press" | "escape-key"
  | "focus-out" | "window-blur" | "close-press" | "back" | "shortcut" | "swipe"
  | "anchor-hidden" | "imperative"
```

Every change callback also receives `details: { reason, event, source, cancel() }`, and
`onOpenChange(open, details)` + `details.cancel()` can veto a single reason — e.g. keep a popover
open on `outside-press` only.

---

## 4. Probe C — Select on touch, and on the keyboard

Touch context: `{ hasTouch: true, isMobile: true, viewport: 400×800, deviceScaleFactor: 2 }`,
`navigator.maxTouchPoints = 1`. Six items: React, Remix, Vue, Svelte, Angular, Solid.

Sequence with `page.tap()`:

1. `tap` on the trigger → opens. `aria-expanded="true"`, content visible, `data-open` present,
   `data-modality="pointer"`, `data-side="bottom"`, `data-align="start"`.
   `document.activeElement` is the **content itself**: `div#c-content[data-slot="select-content"][role="listbox"]`
   (this is the documented "touch focuses the content so no on-screen keyboard appears").
2. `tap` on "Vue" → `#c-value` = `"Vue"`, `aria-expanded="false"`, content `display:none`,
   `onValueChange` fired once with `reason: "item-press"`. Focus moved back to `button#c-trigger`
   (now showing "Vue").
3. No console errors and no library warnings at any point (see §7).

**No `aria-activedescendant` anywhere, by default.** `virtualFocus` defaults to `false`, so focus
moves onto the option element itself:

```
after Enter on the trigger:  activeElement = div#ui-sdk-_r_0_-option-React[data-slot="select-item"][role="option"][tabindex="-1"]
                             highlighted  = [{ text: "React", attrs: {..., "data-highlighted": "" } }]
                             [aria-activedescendant] elements in the document: none
```

Highlighting is exposed as `data-highlighted` on the item; with `virtualFocus` set, the trigger gets
`aria-activedescendant` instead (the `.d.ts` and `select-parts.js` both carry the switch).

**Typeahead**

Keyboard run, both contexts, identical results:

| step | highlighted item | `#c-value` | focus |
| --- | --- | --- | --- |
| Enter on `#c-trigger` | React | `""` | `div#option-React` |
| type `r` | **Remix** | `""` | `div#option-Remix` |
| type `e` (buffer "re") | **Remix** | `""` | `div#option-Remix` |
| Enter | — | **`"Remix"`** | back on `button#c-trigger` |

Important: the typeahead picks the **next** match after the currently highlighted item, not the first
match in the list. With `React` highlighted, `r` moves to `Remix`; the buffer `re` then keeps
`Remix` rather than going back to `React`. A caller that expects "type the first two letters, get the
first matching option" gets the second one. That is the same rule a native `<select>` uses, but it is
not what most combobox implementations do, and this library must not rely on the naive behaviour.

Desktop vs touch comparison: identical for every step above (same highlighted item, same value, same
focus destination). Touch and keyboard differ only in where focus starts when the list opens (content
element vs. the highlighted option).

---

## 5. Failure: closed Select content never unmounts

This is the only failing assertion, and it is a real discrepancy with the shipped docs.

```
FAIL C closed Select content unmounts (docs: closed content unmounts after its exit animation,
     keepMounted defaults false) — element still in the DOM after close: present=true display="none"
     attrs={"id":"c-content","data-slot":"select-content","role":"listbox","tabindex":"-1",
     "data-presentation":"popover","popover":"manual","data-side":"bottom","data-align":"start",
     "style":"position: fixed; inset: round(anchor(bottom), 1px) ...",
     "data-closed":"","hidden":"","aria-labelledby":"c-trigger"}
```

Details, verified separately with a 6-second wait:

- `SelectContent` stays in the DOM indefinitely after closing, with `data-closed=""`, `hidden=""` and
  `display: none` (from the `ui-sdk` cascade layer), and `getBoundingClientRect()` all zeros.
- It is **closed** in every other respect: `aria-expanded="false"` on the trigger,
  `matches(':popover-open') === false`, no pointer or keyboard interaction, `#c-value` updates.
- `keepMounted` is not set, and `@ui-sdk/core`'s `SelectOptions.keepMounted` is documented
  `@defaultValue false`. `docs/popups.md` says "Closed content unmounts after its exit animation.
  `keepMounted` leaves it in the page, hidden."
- The `Popover` in Probe B does unmount its content on close, so this is Select-specific, not a
  probe artefact. It reproduced with `StrictMode` removed and in both the touch and desktop contexts.

Practical consequence for a design-system wrapper: never test "is this Select open" by element
presence, and never target `[data-slot="select-content"]` for "only when open" styling — use
`[data-open]`, `aria-expanded`, or `:popover-open`.

---

## 6. Probe D — Tree and Calendar API fit

### Tree — exact names from the shipped `.d.ts`

`@ui-sdk/react/dist/tree.d.ts` exports exactly: `Tree, TreeGroup, TreeItem, TreeItemCheckbox,
TreeItemIndicator, TreeItemLabel, TreeItems`, plus `createTreeController, toggleTreeChecked,
treeCheckedStates, treeFromPaths, visibleTreeRows`.

Controlled expansion (`@ui-sdk/core/dist/components/tree/tree.d.ts`, `TreeOptions`):

```ts
expanded?: string[]                      // controlled
defaultExpanded?: string[]               // uncontrolled start
onExpandedChange?: (expanded: string[], details: ChangeDetails<TreeExpandedChangeReason>) => void
```

Controlled selection:

```ts
value?: TreeValue<Mode>                  // string | null, or string[] with mode:"multiple"
defaultValue?: TreeValue<Mode>
onValueChange?: (value: TreeValue<Mode>, details: ChangeDetails<TreeValueChangeReason>) => void
mode?: "none" | "single" | "multiple"    // @defaultValue "single"
activation?: "automatic" | "manual"      // @defaultValue "manual"
```

Reason strings: expansion `"item-press" | "trigger-press" | "list-navigation" | "find-in-page" |
"imperative"`; selection `"item-press" | "list-navigation" | "imperative"`.

Disabled nodes: `TreeItem` takes `disabled?: boolean` (plus `branch?: boolean`, `label?: string` for
typeahead, `value: string`). Whole-tree `disabled` and `focusableWhenDisabled` sit on `TreeOptions`.

**Generic id typing: not possible.** Ids are `string` and only `string`:

```ts
type TreeValue<Mode extends TreeMode = "single"> = Mode extends "multiple" ? string[] : string | null;
type TreeItemProps = { value: string; ... }
```

The only generic on `Tree` is the **mode**, not the id: `type TreeProps<Mode extends TreeMode = "single">`,
and the primitive's generic slot is `TreeGeneric { T: string; defaults: { T: "single" }; options: TreeOptions<this["T"] & TreeMode> }`.
A tree of numeric ids has to stringify them and parse them back out of `onValueChange`.

Rendered ARIA, measured in the browser (4 items, 2 levels, one disabled):

```
root:  <div data-slot="tree" role="tree">
item:  <div data-slot="tree-item" role="treeitem" id="ui-sdk-_r_0_-item-src"
            tabindex="-1" aria-labelledby="ui-sdk-_r_0_-label-src" aria-level="1"
            aria-expanded="true" aria-selected="false" data-level="1" data-branch="" data-expanded=""
            aria-posinset="1" aria-setsize="2" style="--tree-level: 1;">
leaf:  aria-level="2" aria-selected="true" data-selected="" tabindex="0"
disabled leaf: aria-disabled="true" data-disabled=""
group: <div data-slot="tree-group" role="group" data-open="" style="--tree-group-height: auto;">
```

One tab stop only: exactly one row carries `tabindex="0"` (the selected/focused one), the rest `-1`.
`aria-selected`, `aria-expanded`, `aria-level`, `aria-posinset`, `aria-setsize`, `aria-disabled` are
all present. Controlled state works: collapsing via `[data-slot="tree-indicator"]` fired
`onExpandedChange` with `reason: "trigger-press"` and `"src" → ""`; re-expanding gave `"src"` back;
clicking the `README.md` row gave `value: "README.md"` with `reason: "item-press"`.

Note the `data-slot` names use the *primitive* name: `tree-item`, `tree-indicator`, `tree-label`,
`tree-group`, `tree-checkbox` — not `tree-item-indicator`.

### Calendar — exact names from the shipped `.d.ts`

`@ui-sdk/react/dist/calendar.d.ts` exports `Calendar, CalendarDay, CalendarGrid, CalendarHeading,
CalendarMonthSelect, CalendarNext, CalendarPrevious, CalendarWeekday, CalendarWeekdays, CalendarWeeks,
CalendarYearSelect, createCalendarController`.

| what | prop | type |
| --- | --- | --- |
| controlled month | `month` | `ISOMonth` = `string`, `"YYYY-MM"` |
| month start (uncontrolled) | `defaultMonth` | `ISOMonth` |
| month change | `onMonthChange` | `(month: ISOMonth, details: ChangeDetails<CalendarMonthChangeReason>) => void` |
| controlled value | `value` | `CalendarValue` |
| value start | `defaultValue` | `CalendarValue` |
| value change | `onValueChange` | `(value: CalendarValue, details) => void` |
| selection shape | `mode` | `"single" \| "multiple" \| "range"` |
| week start | `weekStartsOn` | `number` (0 = Sunday, defaults to locale's) |
| weekday header text | `weekdayFormat` | `"narrow" \| "short" \| "long" \| "two-letter"` |
| month name text | `monthFormat` | `"narrow" \| "short" \| "long"` |
| language | `locale` | `string` |
| time zone for "today" | `timeZone` | `string` |
| months side by side | `months` | `number` (default 1) |
| paging unit | `pageBy` | `"month" \| "page"` |
| range rules | `minDays`, `maxDays`, `allowUnavailable` | `number`, `number`, `boolean` |
| blocked dates | `unavailable` | `DateMatchers` (ISO date, `{from,to}`, `{weekday}`, `{before}`, `{after}`, fn) |

**Value type: ISO strings, never `Date`.** `type ISODate = string` (`"2026-10-16"`, in
`@ui-sdk/core/dist/foundation/date/plain-date.d.ts`), `type ISOMonth = string` (`"2026-10"`), and

```ts
type CalendarValue<Mode extends CalendarMode = CalendarMode> =
  Mode extends "multiple" ? ISODate[] :
  Mode extends "range"    ? [ISODate, ISODate] | null :
                            ISODate | null
```

There is no `Date`, no segments type, no time component. `CalendarDay` takes `value: string` (an ISO
date) and renders an `<td role="gridcell">` with `data-value="2026-10-16"`.

**`Intl` usage.** The `calendar` entry's own JS never calls `Intl` directly; it delegates to
`@ui-sdk/core/dist/foundation/date/{format,week,parse}.js`, which use `Intl.DateTimeFormat` (4 call
sites in `format.js`, 1 in `week.js`), `Intl.Locale` (for the locale's first weekday), `Intl.Segmenter`,
`Intl.DisplayNames` and `Intl.NumberFormat`. So formatting and week start come from the platform
locale data, which is what you want, but it means the output depends on the ICU data of the runtime.

Measured output, `locale` unset (page `lang="en"`):

```
root:            <div data-slot="calendar" data-mode="single">
heading:         "October 2026"        <h2 data-slot="calendar-heading" aria-live="polite">
table:           1 × <table role="grid" aria-label="October 2026">
rows:            6 (role=row), gridcells: 35
column headers:  ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]  (th scope="col" role="columnheader" aria-label="Sunday")
selected day:    <td data-slot="calendar-day" role="gridcell" tabindex="0"
                     aria-label="Friday, October 16, 2026" aria-selected="true"
                     data-value="2026-10-16" data-selected="">
outside day:     data-outside=""
```

Controlled state works: Next fired `onMonthChange` with `reason: "next-press"`,
`"2026-10" → "2026-11"`, heading became `"November 2026"`; a day press fired `onValueChange` with
`reason: "item-press"` and an ISO date (`"2026-12-15"`). Reasons: value `"item-press" | "imperative"`,
month `"previous-press" | "next-press" | "list-navigation" | "item-press" | "select-change" | "imperative"`.

A `<Calendar>` with **no children** renders a complete calendar by itself (heading `<h2>`, Previous,
Next, and a `<table role="grid">` with weekdays and weeks) — it is not a parts-only shell. Both the
bare and the composed form were mounted.

---

## 7. Console log, complete

All 19 messages from the whole run, every page, verbatim:

```
[A][debug] [vite] connecting...
[A][info] %cDownload the React DevTools for a better development experience: https://react.dev/link/react-devtools font-weight:bold
[A][debug] [vite] connected.
[A][error] Failed to load resource: the server responded with a status of 404 (Not Found)     ← /favicon.ico
[B][debug] [vite] connecting...
[B][debug] [vite] connected.
[B][info] %cDownload the React DevTools for a better development experience: ...
[C-touch][debug] [vite] connecting...
[C-touch][debug] [vite] connected.
[C-touch][info] %cDownload the React DevTools for a better development experience: ...
[C-touch][debug] [vite] connecting...
[C-touch][info] %cDownload the React DevTools for a better development experience: ...
[C-touch][debug] [vite] connected.
[C-desktop][debug] [vite] connecting...
[C-desktop][debug] [vite] connected.
[C-desktop][info] %cDownload the React DevTools for a better development experience: ...
[D][debug] [vite] connecting...
[D][debug] [vite] connected.
[D][info] %cDownload the React DevTools for a better development experience: ...
```

**Zero messages from the library itself** — no warnings, no errors, no React key/aria/reactivity
warnings — across popover open/close in four ways, touch select, keyboard typeahead, tree and
calendar. The one 404 is the favicon.

---

## 8. Probe E — bundle cost

Three library builds, `es2022`, ES module, minified (rolldown/oxc via Vite 8), `react`, `react-dom`
and `react/jsx-runtime` external. `@ui-sdk/core` was **not** external, so the numbers include it.
Raw bytes are the emitted `.js` file size; gzip is `gzip -c <file> | wc -c`.

| # | entry | raw bytes | gzip bytes | `@ui-sdk/core` inlined | react external |
| --- | --- | --- | --- | --- | --- |
| 1 | `export { Popover, PopoverTrigger, PopoverContent } from "@ui-sdk/react/popover"` | **148,198** | **45,866** | yes | yes |
| 2 | `export { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectItemText } from "@ui-sdk/react/select"` | **208,853** | **63,137** | yes | yes |
| 3 | `export * from "@ui-sdk/react"` (package root) | — | — | — | — |

Build 3 **fails**, and this is the answer to that part of the brief: **`@ui-sdk/react` has no root
export.** Verbatim:

```
=== BUILD root (.../bundle-entries/root.js) ===
✗ Build failed in 4ms
BUILD FAILED for root: Build failed with 1 error:

[rolldown:vite-resolve] plugin `rolldown:vite-resolve` threw an error

Caused by:
    "." is not exported under the conditions ["module", "browser", "production", "import"] from package /private/var/folders/yb/znlqj18n7236xtksw69350l40000gn/T/opencode/r95-7-probe/ui-sdk/node_modules/@ui-sdk/react (see exports field in .../node_modules/@ui-sdk/react/package.json)
```

`docs/llms.txt` states it outright: "There is no root import from `@ui-sdk/react`." The 69 export
subpaths are the whole API surface; there is nothing to tree-shake a root import against, because
there is no root import.

Supplementary (not one of the three required builds): with `@ui-sdk/core` also external, the React
wrapper alone is

| entry | raw bytes | gzip bytes |
| --- | --- | --- |
| popover | 21,701 | 7,445 |
| select | 28,773 | 9,470 |

so **~85 % of each bundle is `@ui-sdk/core`** (126 KB raw / 38 KB gzip of the popover build, 180 KB
raw / 54 KB gzip of the select build). `@ui-sdk/core` inlines as one unit — the kernel, the popup
foundation, the positioning engine, announcement, layers. Tree-shaking does drop unrelated
primitives: the popover bundle contains no calendar/tree/waterfall code (only false-positive
substrings such as `subtree` and a `[data-slot="carousel-content"]` selector in the aria-live helper).

Build notes, verbatim from the popover build (applies to all three):

```
[MODULE_LEVEL_DIRECTIVE] The semantics of the module level directive "use client" in
"node_modules/@ui-sdk/react/dist/popover.js" may not be preserved when bundling.
```

Vite 8 warns because rolldown does not preserve module-level `"use client"`. Irrelevant for a
client-only Vite app; it matters if this library is consumed from a React Server Components bundler.

---

## 9. Every assertion, verbatim

89 assertions, 88 pass, 1 fails. `PASS`/`FAIL` lines with the detail trimmed to the assertion name:

```
 1 PASS A content is open
 2 PASS A content fully inside 800x600 viewport
 3 PASS A flipped away from bottom (data-side !== requested bottom)
 4 PASS A align preserved as start
 5 PASS A computed position is fixed
 6 PASS A provides --available-height
 7 PASS A provides --available-width
 8 PASS A provides --transform-origin
 9 PASS A content is in the top layer (:popover-open)
10 PASS A content renders in place, not in a body-level portal
11 PASS A document.body children unchanged on open
12 PASS A after resize to 400x300 content is still fully inside
13 PASS A after resize data-side is still reported
14 PASS A after resize available-height does not exceed the viewport
15 PASS A2 JS fallback still places the content inside the viewport
16 PASS A2 JS fallback reports data-side=top
17 PASS A2 JS fallback writes resolved pixel geometry instead of CSS anchor functions
18 PASS B opening moves focus into the content
19 PASS B Escape closes the popover
20 PASS B Escape reason is escape-key
21 PASS B focus returns to the trigger after Escape
22 PASS B outside press closes the popover
23 PASS B outside press reason is outside-press
24 PASS B focus returns to the trigger after an outside press
25 PASS B second trigger press closes the popover
26 PASS B second trigger press reason is trigger-press
27 PASS B focus is on the trigger after toggling closed
28 PASS B Tab out of a non-modal popover closes it
29 PASS B focus leaving reason is focus-out
30 PASS B focus moved to the next element after Tab
31 PASS C touch context reports hasTouch
32 PASS C tap on the trigger opens the Select
33 PASS C tapping an item selects it
34 PASS C tapping an item closes the list
35 FAIL C closed Select content unmounts (docs: closed content unmounts after its exit animation, keepMounted defaults false)
36 PASS C typeahead "re" highlights an item starting with re
37 PASS C Enter commits the highlighted item
38 PASS C list closed after Enter
39 PASS C focus after Enter lands on the trigger
40 PASS C desktop typeahead "re" highlights an item starting with re
41 PASS C desktop Enter commits the highlighted item
42 PASS C desktop focus returns to the trigger after Enter
43 PASS D Tree component accepts expanded/defaultExpanded/onExpandedChange props
44 PASS D Tree component accepts value/defaultValue/onValueChange props
45 PASS D TreeOptions has expanded?: string[]
46 PASS D TreeOptions has onExpandedChange?: (expanded: string[], details)
47 PASS D TreeOptions has value?: TreeValue<Mode>
48 PASS D TreeOptions has onValueChange?: (value: TreeValue<Mode>, details)
49 PASS D TreeValue is string-only, for every mode
50 PASS D TreeItemProps.value is `string`
51 PASS D TreeItemProps has disabled?: boolean
52 PASS D TreeMode is none|single|multiple
53 PASS D TreeProps generic parameter is TreeMode, not the id type
54 PASS D tree generic parameter T is string (the mode), not the item id
55 PASS D TreeItem takes value/branch/disabled/label/children
56 PASS D CalendarOptions has month?: ISOMonth
57 PASS D CalendarOptions has defaultMonth?: ISOMonth
58 PASS D CalendarOptions has onMonthChange?: (month: ISOMonth, details)
59 PASS D CalendarOptions has value?: CalendarValue
60 PASS D ISOMonth is a string
61 PASS D ISODate is a string
62 PASS D weekdayFormat union
63 PASS D monthFormat union
64 PASS D weekStartsOn?: number
65 PASS D locale?: string
66 PASS D timeZone?: string
67 PASS D months?: number
68 PASS D pageBy?: month|page
69 PASS D calendar implementation is built on @ui-sdk/core's foundation/date helpers
70 PASS D Intl.DateTimeFormat used by the calendar's date formatting
71 PASS D Intl.Locale used for week start
72 PASS D Tree root has role=tree
73 PASS D Tree items have role=treeitem
74 PASS D branch item exposes aria-expanded
75 PASS D selection exposes aria-selected
76 PASS D disabled item exposes aria-disabled
77 PASS D aria-level is set on items
78 PASS D exactly one row has tabindex=0 (single tab stop)
79 PASS D controlled expanded prop drives the tree (collapse)
80 PASS D onExpandedChange reports a reason
81 PASS D controlled expanded prop lets a branch re-expand
82 PASS D controlled value prop drives selection
83 PASS D Calendar heading renders the month
84 PASS D Calendar renders a table grid with gridcells
85 PASS D Calendar weekday column headers are localized
86 PASS D Calendar marks the selected day with aria-selected
87 PASS D controlled month prop drives the calendar
88 PASS D controlled value receives an ISO date string
89 PASS D onValueChange reason is item-press
```

`run.sh` exits `1` because assertion 35 fails. That is the intended signal, not a broken harness.

---

## 10. What this package supplies, and what it does not

**Supplies, verified in a real browser:**

- Edge-aware popup placement: flips `bottom → top`, clamps to the `collisionPadding` (default 8),
  reports final `data-side`/`data-align`, exposes `--available-height`, `--available-width`,
  `--anchor-width`, `--anchor-height`, `--transform-origin`, `--arrow-offset`; re-runs on resize.
- Both placement engines: CSS anchor positioning when supported (the default in current Chrome),
  a JS `inset` fallback with identical geometry when it is not.
- Top-layer rendering without a portal, `popover="manual"` + `:popover-open`, unchanged `document.body`.
- Focus: moves focus in on open (touch → the content, keyboard/mouse → first focusable), returns it
  to the trigger on Escape, outside press and trigger toggle; `finalFocus`, `initialFocus` override it.
- Dismissal: four distinct, cancellable reasons (`escape-key`, `outside-press`, `trigger-press`,
  `focus-out`); `dismissible={false}` and `onDismissAttempt` exist in `DismissOptions`
  (`@ui-sdk/core/dist/foundation/popups/dismissal.d.ts`) — read, not exercised by this probe.
  `presentation="auto" | "sheet"` for small touch screens with swipe-to-dismiss.
- Touch: `page.tap()` opens, selects and closes correctly with pointer-modality focus handling.
- Tree with fully controlled expansion **and** selection, tri-state checkable, disabled nodes,
  `loadChildren`, `hiddenUntilFound`, single tab stop, complete ARIA.
- Calendar with controlled month and value, ISO string values, `Intl`-backed formatting, week start,
  ranges, unavailable dates, a working headless (childless) default rendering.

**Does not supply, or supplies in a shape that forces a decision:**

| gap | detail |
| --- | --- |
| No root import | `@ui-sdk/react` has no `"."` export; a "import everything" entry does not build. Every consumer must import per component. |
| No styles beyond `web.css` | `web.css` is a modern neutral look driven by `--ui-*` CSS vars; nothing 95-flavoured. `web.css` is also what turns `--available-height` into `max-height: var(--available-height)` — the variable is set inline on the content either way, but a caller that does not import `web.css` must write that rule (and its own border/padding/background) itself. |
| Tree ids are `string` only | no generic id; numeric ids must be stringified, `onValueChange` hands back strings. |
| Calendar values are ISO strings only | no `Date`, no segments, no time; convert at the boundary. No generic `T` for custom date types. |
| Select never unmounts its closed content | contradicts its own docs (§5); presence is not a valid "is open" test. |
| Typeahead matches *after* the current highlight | typing `r` with `React` highlighted lands on `Remix`; not first-match. |
| Popover role is `dialog` | `role="dialog"` on the content, `aria-haspopup="dialog"` on the trigger; not a menu/listbox. For 95 menus use `Menu`, for selects use `Select`. |
| In-place rendering changes CSS inheritance | open content is a DOM child of the trigger's parent, so `& > *`, `space-y-*`, `:first-child` also hit it. `popups.md` recommends `& > :not([popover])`. |
| `"use client"` is module-level | lost by rolldown/RSC bundlers (§8); irrelevant for a client-only Vite app. |
| All the behaviour weight is in `@ui-sdk/core` | 4.1 MB + 8.6 MB installed, 0 dependencies, 3 peers; ~85 % of a popover bundle is the core. |
| No public positioning primitive | neither package exports `./position` or `./portal` (`@ui-sdk/react` has 69 subpaths, `@ui-sdk/core` 71, and none of them is one). `side`/`align`/`anchor` are props on each content part, so a custom 95 tooltip cannot borrow the placement engine without also taking `Popover`/`Tooltip`'s dismissal and focus rules. |

---

## 11. Files in this directory

```
index.html, main.jsx, styles.css, vite.config.mjs   fixture (?probe=a|b|c|d)
probe.mjs        Playwright assertions, one PASS/FAIL line each, final summary
run.sh           installs if needed, starts vite on 5181, runs probe.mjs, stops vite, runs bundle.mjs
bundle.mjs       the three Probe E library builds
bundle-entries/  the three entry files it writes
bundle-out/      build output (bundle-out/{popover,select,root})
edge.png                     Probe A screenshot, 800x600, after the flip
edge-no-anchor.png           Probe A2 screenshot, CSS anchor positioning disabled
run.log                      full output of the last ./run.sh
```

`extracted/` and `ui-sdk-react-0.1.0-beta.25.tgz` were already in this scratch directory when the
probe started; they are not mine and were left untouched.

---

# Round 2

Round 1 stands as written: `probe.mjs` still reports **89 assertions, 88 pass, 1 fail**, unchanged,
and its bundle numbers are identical. Round 2 adds `round2.mjs` (61 assertions) and the `r2.html` /
`r2.jsx` fixture. `run.sh` now runs `probe.mjs`, then `round2.mjs`, then stops Vite and runs
`bundle.mjs`.

```
SUMMARY: 89 assertions, 88 passed, 1 failed     (probe.mjs, round 1 — unchanged)
SUMMARY: 61 assertions, 60 passed, 1 failed     (round2.mjs, round 2)
```

## R2-1. Which CSS the fixture imports, and what depends on it

**Yes — the round-1 fixture imported both package stylesheets**, from one file that `main.jsx` imports:

`styles.css`, lines 1-2, verbatim:

```css
@import "@ui-sdk/core/layer.css";
@import "@ui-sdk/core/web.css";
```

`main.jsx` line 4: `import "./styles.css"`. Nothing else in the fixture imports package CSS.

### The package also injects CSS at runtime, which no import controls

Before any popover opens, and with **no** package CSS imported at all, mounting a Popover adds two
`<style id="ui-sdk-…">` elements to `<head>`. Both pages get exactly these, byte for byte:

```
ui-sdk-popover-reset  (331 B)
  @layer ui-sdk { :where([data-slot="popover-content"][popover], [data-slot="popover-backdrop"][popover]) {
    inset: auto; width: auto; height: auto; max-width: none; max-height: none; margin: 0;
    padding: 0; border: 0; overflow: visible; color: inherit; background: none }
    :where([data-slot="popover-backdrop"][popover]) { inset: 0 } }

ui-sdk-hidden  (102 B)
  @layer ui-sdk { :where([data-slot][hidden]:not([hidden="until-found"])) { display: none !important } }
```

So "no ui-sdk CSS" has to mean two different things, and both are measured below:
`css=none` (no import; runtime sheets still there) and `css=none` + `__stripUiSdkCss()` (both gone).

### The same page, with and without the package CSS

8 items, 800×600, trigger at right:8/bottom:8, measured after opening:

| | with `layer.css` + `web.css` | without any package CSS import |
|---|---|---|
| content rect | `{x:552, y:302, w:240, h:254, right:792, bottom:556}` | `{x:552, y:359, w:240, h:208, right:792, bottom:567}` |
| fully on screen | yes | yes |
| `data-side` / `data-align` | `top` / `start` | `top` / `start` |
| computed `position` | `fixed` | `fixed` |
| computed `inset` | `294px 8px 40px 552px` | `351px 8px 29px 552px` |
| `--available-height` | `548px` | `559px` |
| `max-height` | `548px` | **`none`** |
| `overflow-y` | `auto` | **`visible`** |
| `background` | `oklch(1 0 0)` | **`rgba(0, 0, 0, 0)`** |
| `border` | `1px solid oklch(0.919 0 0)` | **`0px none rgb(0, 0, 0)`** |
| `padding` | `16px` | **`0px`** |
| `margin` | `8px 0px 4px` | `8px 0px 4px` |
| arrow box | `{x:731, y:319, 10×10}`, inline `position:absolute; left:178px`, `--arrow-offset:183px` | `{x:737, y:567, 10×10}`, inline `position:absolute; left:185px`, `--arrow-offset:190px` |

After `setViewportSize({width:400, height:300})` while open:

| | with CSS | without CSS |
|---|---|---|
| content rect | `{x:152, y:8, w:240, h:248, bottom:256}` | `{x:152, y:59, w:240, h:208, bottom:267}` |
| fully on screen | yes | yes (it shrank enough to still fit) |
| `max-height` | `248px` (= `--available-height`) | `none` |

`--available-height` differs (548 vs 559) because it is **measured from the element's own box**, not
from a constant: with CSS the panel is 254 tall, without it 208. The variable is written either way.

### Where the difference comes from

`web.css:951-975` — one rule that the panel shares with menu/select/combobox/autocomplete content:

```css
:is( [data-slot="menu-content"], … [data-slot="popover-content"], … ) {
  min-width: 10rem;
  max-height: var(--available-height);
  margin: 0;
  padding: calc(var(--ui-spacing) * 1);
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--ui-border);
  border-radius: calc(var(--ui-radius) * 1.5);
  background: var(--ui-background);
  box-shadow: var(--ui-shadow);
  color: var(--ui-foreground);
  font-size: var(--ui-font-size);
  outline: none;
}
```

and `web.css:996-1002`, later in the same layer with the same specificity, so it wins on padding and
adds a flex layout:

```css
:is([data-slot="popover-content"], [data-slot="hover-card-content"]) {
  display: flex;
  flex-direction: column;
  gap: calc(var(--ui-spacing) * 2);   /* 8px */
  max-width: 20rem;                    /* 320px */
  padding: calc(var(--ui-spacing) * 4);/* 16px */
}
```

`--ui-spacing` is `0.25rem`, so `*4` is 1rem = 16px, which is what the measurement shows. The
runtime reset is `:where(...)` (specificity 0), so any `:is(...)` rule in the same layer beats it.

### The arrow

The arrow is rendered in both cases and always gets the same treatment from the library:

```
with web.css   inline style: width:10px; height:10px; background:black; position:absolute; left:178px;
without CSS    inline style: width:10px; height:10px; background:black; position:absolute; left:185px;
both           data-side="top", --arrow-offset: 183px / 190px
```

`position()` writes `position: absolute` and **the cross-axis offset only** (`left` for a vertical
side, `top` for a horizontal one). It never writes which edge the arrow sits on — that is expected to
come from your CSS keyed on `[data-side]`, and `web.css` contains **no arrow rules at all**
(`grep -c arrow node_modules/@ui-sdk/core/dist/web.css` → `0`). So without your own arrow CSS:

- with `web.css`: the content is `display:flex; flex-direction:column`, so the absolutely positioned
  arrow's static position is the flex content-box start, `top:16px` → **17px below the content's top
  edge**, while `data-side="top"` means the popup is above the trigger and the arrow belongs on the
  bottom edge. It shows, at the wrong edge.
- without `web.css`: the content is a plain block, so the arrow's static position falls after the
  `<ul>` → `top:208px` = exactly the content's bottom edge (10px past it), which is where a
  `side="top"` arrow belongs, by luck of document order.

And an arrow with no box from any CSS is `0×0` and invisible, while still getting
`position:absolute; left:190px; data-side="top"` — `rect {x:742, y:567, w:0, h:0}`.

So: the arrow's *existence*, its cross-axis offset, `data-side`, `data-align` and `--arrow-offset` are
the library's; its size and its along-axis edge are yours.

### With the runtime sheets stripped as well

`__stripUiSdkCss()` removed `ui-sdk-popover-reset` (331 B) and `ui-sdk-hidden` (102 B), and the panel
went back to the browser's own popover box:

```
rect {x:538, y:345, w:254, h:222}   padding 4px   border 3px solid rgb(0,0,0)
background rgb(255,255,255)         margin 8px 0px 4px   max-height none   overflow-y auto
```

That is Chrome's UA `[popover]` style (`padding: 0.25em`, `border: solid`, `background: Canvas`), so
the reset exists to remove it and `web.css` exists to replace it.

### The case where the missing CSS actually breaks the fit

Same page with 24 items, then resized to 400×300:

| | rect | fully on screen | `max-height` |
|---|---|---|---|
| with CSS | `{x:152, y:8, w:240, h:248, bottom:256}` | **yes** | `248px`, `overflow-y:auto` |
| without CSS | `{x:152, y:-357, w:240, h:624, bottom:267}` | **no — top edge 357px above the viewport** | `none`, `overflow-y:visible` |

At 800×600 the same 24-item panel is `{y:-57, h:624}` without CSS (57px off the top) and
`{y:8, h:548}` with it. So placement still chooses `side=top` and still pins `right:792` without any
CSS, but nothing stops the panel from growing past the viewport: the flip is geometry, the *fit* is
`max-height: var(--available-height)`.

### What depends on the package CSS, plainly

**Does not depend on it (all geometry, all engine):** `data-side`/`data-align`, the flip, the shift,
the `right:8px` pin, `position: fixed`, the `inset` values, `--available-height`,
`--available-width`, `--transform-origin`, `--arrow-offset`, `--anchor-width`, the arrow's
`position:absolute` and its cross-axis `left`, and the top layer. All of that is inline style written
by `position()`.

**Depends on `web.css`:** the panel's `max-height`/`overflow-y` cap (the only thing that stops a tall
panel leaving the viewport), `padding`, `border`, `background`, `min-width: 10rem`,
`max-width: 20rem`, `display:flex` + `gap`, and `font-size: 0.8125rem` — which is also why the panel
is 254px tall with it and 208px without. Also `layer.css` only pre-declares the `@layer ui-sdk` order;
the layer still exists without it. Neither file styles the arrow, so the arrow's size and edge are
always yours.

**Depends on the runtime sheets:** removing the browser's own popover box (`padding/border/background/
inset`), and `display:none` for `[hidden]` closed content.

## R2-2. `position()` on its own: bundle cost

Entry, exactly as asked:

```js
import { position } from "@ui-sdk/core"
export { position }
```

| build | raw | gzip |
|---|---|---|
| `@ui-sdk/core` bundled | **18,897 B** | **6,533 B** |
| `@ui-sdk/core` external | **41 B** | **87 B** |

It **stays small — it is fully tree-shaken.** Rolldown pulled in 6 modules in total (the entry plus
5 files), and every one is the positioning engine:

```
21718 B  node_modules/@ui-sdk/core/dist/foundation/platform/position.js
 2960 B  node_modules/@ui-sdk/core/dist/foundation/platform/anchoring.js
 2774 B  node_modules/@ui-sdk/core/dist/foundation/platform/moves.js
  454 B  node_modules/@ui-sdk/core/dist/foundation/platform/style.js
  363 B  node_modules/@ui-sdk/core/dist/foundation/platform/sides.js
    0 B  bundle-entries/position.js  (the entry itself)
```

No component, no kernel, no list machinery. (41 B for the external build, gzip 87 B, is gzip
overhead on a one-line re-export.)

Runtime confirmation, not just types — `position(anchor, el, {side:"bottom", align:"start",
sideOffset:8})` on two live divs in Chrome:

```
anchor   rect {x:600, y:400, w:120, h:32}
el       before {x:600, y:440, w:240, h:180}   ← already placed, see R2-3
         after  {x:600, y:440, w:240, h:180}
data-side=bottom data-align=start --available-height=252px --available-width=884px
--transform-origin=0px -8px
inline: position: fixed; inset: round(anchor(bottom), 1px) auto auto round(min(max(0px + anchor(left),
        min(8px, anchor(right))), max(100% - 248px, -240px + anchor(left))), 1px); margin: 8px 0px;
        position-anchor: --ui-anchor-1; position-try-fallbacks: flip-y; position-visibility: always; …
```

So it works at runtime, places the element 8px below the anchor's bottom edge, and writes the same
variables the components use.

## R2-3. Does `position()` alone need any CSS from the package? No.

`position()` writes the element's own `position`, `inset`, `margin`, `left`, `top` **inline** before it
measures anything (`@ui-sdk/core/dist/foundation/platform/position.js`, the `Object.assign(el.style, {
position: "fixed", inset: "auto", margin: "0", left: "0", top: "0" })` at the top of the function).
Measured, same numbers in both cases:

| | with `web.css` | without `web.css` |
|---|---|---|
| target `style` before | `position: fixed; width: 240px; height: 180px; background: rgb(255, 221, 221)` | same |
| computed `position` | `fixed` | `fixed` |
| computed `inset` | `432px 60px 72px 600px` | `432px 60px 72px 600px` |
| computed `left` / `top` | `600px` / `432px` | `600px` / `432px` |
| rect | `{x:600, y:440, w:240, h:180}` | `{x:600, y:440, w:240, h:180}` |
| `data-side` / `data-align` | `bottom` / `start` | `bottom` / `start` |
| `--available-height` / `--available-width` | `252px` / `884px` | `252px` / `884px` |

And it does not need the element to be positioned already: a second div with **no** `position` in its
style at all went from `{x:24, y:48, w:240, h:180}` / computed `static` to
`{x:600, y:440, w:240, h:180}` / computed `fixed`, with the same `data-side=bottom`.
`position()` is self-contained; the only thing `web.css` adds is the panel's own look, which
`position()` never touches.

## R2-4. Select option typing

From `@ui-sdk/core/dist/components/select/select.d.ts`:

```ts
type SelectItemProps<T = string> = {
    /** The text the trigger shows and typing finds, when the content isn't plain text. */
    label?: string;
    /** Keeps the item from being chosen. The keyboard and the pointer skip it. */
    disabled?: boolean;
    /** The item's position among all items, for virtualized lists. Sets aria-posinset/aria-setsize. */
    index?: number;
    /** What the value becomes when the item is chosen. A string, or any value with `itemToValue`. */
    value: T;
};

type ListItem<T = string> = { value: T; label: string; keywords?: string[]; disabled?: boolean };
type ListData<T = string, Item extends ListItem<T> = ListItem<T>> =
    (Item | ListGroup<T, Item> | ListSeparator | (T & string))[];
```

`items` (there is one, plus `emptyItems`):

```ts
items?: ListData<T>;
emptyItems?: ListData<T>;
```

`onValueChange`, single and multiple, from `SelectSingleOptions` / `SelectMultipleOptions`:

```ts
// single (multiple?: false)
value?: T | ItemsOf<T> | null;
onValueChange?: (value: NoInfer<T> | null, details: ChangeDetails<SelectValueChangeReason>) => void;
// multiple: true
value?: T[];
onValueChange?: (value: T[], details: ChangeDetails<SelectValueChangeReason>) => void;
```

and `type ItemsOf<T> = T extends unknown ? never : T[]`, which evaluates to `never` for every concrete
`T` — it is a no-op, so single-mode `value` is effectively `T | null`.

**Yes, option values can be anything, not just `string`/`null`.** `T` is a free generic defaulting to
`string`, and object values are supported through three dedicated props:

```ts
itemToValue?: (value: T) => string;              // the string it submits as / is identified by
itemToLabel?: (value: T) => string;              // the text the trigger shows
isItemEqualToValue?: (itemValue: T, value: T) => boolean;  // identity for object values
```

`@ui-sdk/react`'s `SelectProps<T = string, Multiple …>` is inferred from `value`, `defaultValue`,
`items` or `onValueChange`, and `SelectItem` is `<T = string>(props: … & SelectItemProps<T>)`. Checked
with the installed `tsc` (typescript 7.0.2, `--strict --noEmit`) rather than asserted:

```ts
import type { ListData, SelectItemProps } from "@ui-sdk/core/select"
type Row = { id: string; name: string }

const item: SelectItemProps<Row> = { value: { id: "a", name: "A" }, label: "A" }   // ok
const data: ListData<Row> = [{ value: { id: "a", name: "A" }, label: "A" }]        // ok
const plain: SelectItemProps = { value: "react" }                                  // ok (default T = string)
const num: SelectItemProps<number> = { value: 1 }                                  // ok

// @ts-expect-error a Row is not a string
const wrong: SelectItemProps = { value: { id: "a" } }                              // rejected, as expected
```

Both files compile with `exit=0`, and the `@ts-expect-error` proves an object is *not* accepted for
the default `string` item — so the generic is real, not a widened `unknown`.

The other props asked for, all on `SelectSharedOptions<T>`:

| prop | exact type & doc |
|---|---|
| `name` | `name?: string` — "The name the value submits under. Without one, the select submits nothing." |
| `form` | `form?: string` — "The id of a form to belong to, when the select isn't inside that form." |
| `disabled` | `disabled?: boolean` — native semantics: can't be focused or changed, value not submitted. |
| `readOnly` | `readOnly?: boolean` — "Keeps the select focusable and its value submitted, but stops changes." |
| `placeholder` | `placeholder?: string` — "What the value shows while nothing is selected." (also on `SelectValue`) |
| `required` | `required?: boolean` — blocks submit with the browser's own message |
| `autoComplete` | `autoComplete?: string` |
| `formatValue` / `renderValue` | **do not exist.** Formatting is `SelectValue`'s `children` (a render function of its state), `SelectItemText`, `itemToLabel`, and `maxLabels?: number` + `getMoreLabel?: (count: number) => string` on `SelectValue`. |

## R2-5. Tabs and Toolbar

`TabsProps` (`@ui-sdk/core/dist/components/tabs/tabs.d.ts`):

```ts
type TabsOptions<T extends string = string> = {
  value?: T | null;                      // controlled; null selects nothing
  defaultValue?: T | null;               // defaults to the first enabled tab
  onValueChange?: (value: T | null, details: ChangeDetails<TabsValueChangeReason>) => void;
  orientation?: "horizontal" | "vertical";   // @defaultValue "horizontal"
  activation?: "automatic" | "manual";       // @defaultValue "automatic"
  loop?: boolean;                            // @defaultValue true
  hiddenUntilFound?: boolean;                // @defaultValue false
  controller?: TabsController<T>;
}
```

Reasons: `"item-press" | "list-navigation" | "find-in-page" | "item-removed" | "imperative"`.

Verified in the browser: `role=tablist` / `role=tab` / `role=tabpanel`, one `tabindex="0"` and the
rest `-1`, `aria-selected`, `aria-controls`, `aria-labelledby` on the panel, and — on the **horizontal**
list — **no `aria-orientation`** (only `data-orientation="horizontal"`, which is acceptable since
ARIA's default is horizontal), while a **vertical** tablist does get `aria-orientation="vertical"`.
`activation="manual"`: ArrowRight moved focus to "Two" while "One" stayed selected, Enter selected it.

**Multiple rows / wrapping tab lists: not supported.** Nothing in the tabs implementation measures
rows, and the key map is one axis only
(`tabs.js:385`: `...state.orientation === "vertical" ? ["ArrowUp","ArrowDown"] : ["ArrowLeft","ArrowRight"]`).
Consequences for a 95-style tab strip that wraps onto two rows:

- there is exactly one tab stop, and the arrows walk the DOM order with `loop` wrapping index-wise,
  so Left/Right jump across a row boundary instead of staying on the row;
- ArrowDown/ArrowUp do nothing on a horizontal list, because the orientation is a single axis;
- there is no vertical-and-horizontal combination, and no row-aware "next row" key;
- `orientation` is the only layout input, and it is `"horizontal" | "vertical"` with nothing between.

A wrapped strip has to be built as several `Tabs`/`TabsList` groups, or accept the linear arrow path.

`ToolbarProps` (`@ui-sdk/core/dist/components/toolbar/toolbar.d.ts`):

```ts
type ToolbarOptions = {
  orientation?: "horizontal" | "vertical";  // @defaultValue "horizontal"
  loop?: boolean;                           // @defaultValue true
  disabled?: boolean;                       // @defaultValue false
  controller?: ToolbarController;
}
```

Parts: `Toolbar, ToolbarButton, ToolbarLink, ToolbarInput, ToolbarGroup, ToolbarSeparator`.

Measured on `<Toolbar orientation="horizontal">` with three buttons, the third `disabled`:

```
root:    role="toolbar" aria-orientation="horizontal" data-orientation="horizontal"
buttons: tb-1 tabindex=0 | tb-2 tabindex=-1 | tb-3 tabindex=-1 aria-disabled="true" data-disabled=""
ArrowRight: tb-1 → tb-2 → tb-3
```

So **yes: roving focus and arrow-key navigation, and yes: `aria-orientation` on `role=toolbar`.**
A disabled item stays reachable with the arrows (`aria-disabled`, not the native attribute) unless you
set `focusableWhenDisabled={false}`. It has the same one-axis limitation as Tabs; that is correct for
a toolbar, which is a single row by definition.

## R2-6. Slider

`SliderOptions<Value extends number | number[] = number | number[]>`:

```ts
value?: Value;            // number for one thumb, number[] for a range: [20, 80]
defaultValue?: Value;     // @defaultValue min
onValueChange?: (value: Value, details: SliderValueChangeDetails) => void;   // every step
onValueCommit?: (value: Value, details: SliderValueCommitDetails) => void;   // once per interaction
min?: number;             // 0
max?: number;             // 100
step?: number;            // 1, counted from min
largeStep?: number;       // @defaultValue 10 steps; Page Up/Down and Shift+arrow
minStepsBetweenThumbs?: number;  // 0
orientation?: "horizontal" | "vertical";   // "horizontal"
thumbAlignment?: "center" | "edge";        // "center"
disabled?: boolean; readOnly?: boolean; required?: boolean;
name?: string;            // submits the number, or "start/end" for a range
form?: string;
format?: NumberFormat;    // Intl.NumberFormat options or a function of the value
locale?: string;
controller?: SliderController<Value>;
```

**No marks/ticks support.** There is no `marks` or `ticks` prop anywhere in the slider typings, and no
part for them; you render your own labels and use `SliderThumb`'s render function for the rest.

`aria-valuetext` comes from `format`: the thumb is a **native `<input type="range">`** inside the
thumb, and that input carries `role="slider"`, `aria-valuetext`, `aria-orientation`, `min/max/step`,
and — for a range — `min`/`max` clamped to its neighbours:

```
#slider   input: type=range role=slider data-slot=slider-thumb-input aria-label="Volume"
          min=0 max=100 step=1 value=50 aria-valuetext=…
#slider-range  [0]: min=0 max=79 value=20 | [1]: min=21 max=100 value=80   (minStepsBetweenThumbs=1)
```

Keyboard, measured from `Home` on a `min=0 max=100 step=1` slider:

| key | value |
|---|---|
| `Home` | `0` |
| `End` | `100` |
| `Home`, then `PageUp` | `10` (one `largeStep`) |
| then `PageDown` | `0` |
| then `ArrowRight` | `1` |
| then `ArrowLeft` | `0` |
| then `Shift+ArrowRight` | `10` |

RTL: the slider has **no direction handling of its own** — no `rtl`/`direction` reference in
`slider.js` or its docs — so it inherits the native range input's behaviour. Measured inside
`dir="rtl"` with `step=10`:

```
before 50 → ArrowRight → 40   (ArrowRight decreases, i.e. the browser's RTL range semantics)
```

## R2-7. `DatePicker` (`@ui-sdk/react/date-picker`)

```ts
type DatePickerValue = ISODate | [ISODate, ISODate] | null;   // ISODate = string, "YYYY-MM-DD"
mode?: "single" | "range";                                    // @defaultValue "single"
```

**ISO strings, never `Date` objects** — same as Calendar. Parts: `DatePicker, DatePickerInput,
DatePickerTrigger, DatePickerContent, DatePickerHint, DatePickerClear, DatePickerPreset`.

**Typed input: yes.** `DatePickerInput` is "a text input that reads a date typed in the page's language
on Enter or blur", with `end` for a range's end, and `DatePickerHint` renders the format to type
(like `"MM/DD/YYYY"`) and describes the inputs. `DatePickerState.invalid` reports text that isn't a
pickable date. A typed commit reports `reason: "input-commit"`.

**Calendar composition: parts, not a component prop.** There is **no** `calendar` /
`renderCalendar` prop:

- `DatePickerContent` renders the calendar for you when it has no children ("Without children it
  renders Previous, the heading, Next and a grid for each month; every Calendar part works inside it"),
  and takes `children` when you want to compose it.
- `@ui-sdk/react/date-picker` re-exports the whole Calendar part set —
  `CalendarDay, CalendarGrid, CalendarHeading, CalendarMonthSelect, CalendarNext, CalendarPrevious,
  CalendarWeekday, CalendarWeekdays, CalendarWeeks, CalendarYearSelect` — so you build the calendar
  markup inside `DatePickerContent` from Calendar parts.
- The root `DatePicker` takes `children` and, without them, renders "an input, or two in range mode,
  the trigger and the popup".

So: **custom content yes (children everywhere), a custom calendar *component* no** — the calendar must
be composed from the Calendar parts, which is what makes a 95 calendar skin possible without
re-implementing the grid.

The root also inherits the whole Calendar option set:

```ts
type DatePickerOptions = Omit<CalendarOptions,
  "mode" | "value" | "defaultValue" | "onValueChange" | "onMonthChange" | "controller"
  | "deselectable" | "onFocusedChange" | "onAnchorChange"> & PortalProps & {
    mode?: DatePickerMode; value?: DatePickerValue; defaultValue?: DatePickerValue;
    onValueChange?: (value: DatePickerValue, details) => void;
    onMonthChange?: (month: ISOMonth, details) => void;
    open?: boolean; defaultOpen?: boolean; onOpenChange?; onOpenChangeComplete?;
    closeOnSelect?: boolean;            // @defaultValue true
    presentation?: PresentationSetting<"popover">;
    name?: string; startName?: string; endName?: string; form?: string; required?: boolean;
    controller?: DatePickerController;
  } & DismissOptions<DatePickerOpenChangeReason>;
```

So `months`, `pageBy`, `locale`, `weekStartsOn`, `weekdayFormat`, `monthFormat`, `fixedWeeks`,
`showOutsideDays`, `today`, `timeZone`, `min`, `max`, `unavailable`, `minDays`, `maxDays`,
`allowUnavailable`, `disabled`, `readOnly` all reach the date picker. Value reasons:
`"item-press" | "input-commit" | "preset-press" | "clear-press" | "reset" | "restore" | "imperative"`.

## R2-8. The round-1 failure, with `keepMounted={false}` set explicitly

**No — it still does not unmount.** `<SelectContent id="k-content" keepMounted={false}>`, opened,
then an item clicked; sampled at 0, 200, 600, 1600 and 3600 ms after the close:

```
open:  {"present":true,"expanded":"true"}
t+0    {"present":true,"expanded":"false","value":"Vue"}
t+200  {"present":true,"expanded":"false","value":"Vue"}
t+600  {"present":true,"expanded":"false","value":"Vue"}
t+1600 {"present":true,"expanded":"false","value":"Vue"}
t+3600 {"present":true,"expanded":"false","value":"Vue"}

FAIL 8 keepMounted={false} unmounts the closed Select content — still present at the last sample:
     {"present":true,"expanded":"false","value":"Vue"}
PASS 8 the selection still applied while unmounted — "Vue"
```

So `keepMounted` is not the explanation and setting it to `false` explicitly changes nothing: the
Select's content element stays in the DOM, `hidden` and `data-closed`, with `display:none`, while the
component is closed in every other respect. The round-1 failure stands, with a sharper statement:
**`SelectContent` is never unmounted on close in 0.1.0-beta.25, whatever `keepMounted` says.** Keeping
the closed element mounted is Select-specific: Probe B's `PopoverContent` unmounted on every close.

## R2-9. Every round-2 assertion

61 assertions, 60 pass, 1 fails.

```
--- 1. CSS dependency ---
PASS 1 the fixture's round-1 page did import package CSS
PASS 1 page without any package CSS import still loads the package's runtime stylesheets
PASS 1 the placement decision is CSS-independent: same data-side and same right edge
PASS 1 --available-height is written without package CSS
PASS 1 max-height: var(--available-height) comes from web.css only
PASS 1 overflow-y:auto comes from web.css only
PASS 1 padding and border come from web.css only
PASS 1 background comes from web.css only
PASS 1 the arrow is rendered and absolutely positioned by JS in both cases
PASS 1 the arrow's cross-axis offset is inline; the along-axis edge is not written by the library
PASS 1 without arrow CSS the arrow lands on the flex content-box top with web.css, and at the content bottom without it
PASS 1 an arrow with no box from any CSS has a 0x0 rect
PASS 1 stripping the runtime sheets as well reverts the panel to the UA popover box
PASS 1 without web.css the 8-item panel is still fully on screen at 400x300
PASS 1 web.css is what keeps a 24-item panel on screen at 400x300
--- 2. position() bundle cost ---
PASS 2 a position()-only entry bundles
PASS 2 it stays small instead of dragging in components
PASS 2 no unrelated components are pulled in
--- 3. position() at runtime ---
PASS 3 position() places the element (web.css=with)
PASS 3 position() sets data-side/data-align and the CSS vars (web.css=with)
PASS 3 position() forces position:fixed on the element itself (web.css=with)
PASS 3 position() also places an element that had no position of its own (web.css=with)
PASS 3 position() places the element (web.css=none)
PASS 3 position() sets data-side/data-align and the CSS vars (web.css=none)
PASS 3 position() forces position:fixed on the element itself (web.css=none)
PASS 3 position() also places an element that had no position of its own (web.css=none)
PASS 3 with and without web.css the element lands in the same place
PASS 3 the geometry comes from inline style, not from a stylesheet
--- 4. Select ---
PASS 4 SelectItemProps.value is generic T (defaults to string)
PASS 4 value can be an object with itemToValue
PASS 4 no formatValue/renderValue prop exists on Select
PASS 4 Select has name/form/disabled/readOnly/placeholder
--- 5. Tabs and Toolbar ---
PASS 5 Tabs value is a string|null, generic over the tab value
PASS 5 Tabs has activation manual|automatic
PASS 5 Toolbar has orientation + loop + disabled
PASS 5 tablist exposes orientation as data-orientation
PASS 5 tablist does not set aria-orientation (toolbar does)
PASS 5 tabs are one tab stop (roving tabindex)
PASS 5 manual activation: ArrowRight moves focus without selecting
PASS 5 Enter selects the focused tab in manual mode
PASS 5 toolbar exposes role=toolbar and aria-orientation
PASS 5 Toolbar provides roving focus with arrow keys
PASS 5 a disabled toolbar item stays focusable (aria-disabled)
PASS 5 a vertical tablist uses ArrowDown/ArrowUp and ignores ArrowLeft/ArrowRight
PASS 5 a vertical tablist sets aria-orientation=vertical
--- 6. Slider ---
PASS 6 Slider value is number | number[] (array = range)
PASS 6 Slider has no marks/ticks prop
PASS 6 Slider formats via `format` (NumberFormat) into aria-valuetext
PASS 6 the thumb is a native input[type=range] with role=slider and aria-valuetext
PASS 6 a range slider has one input per thumb
PASS 6 neighbouring thumbs clamp the input's min/max
PASS 6 Home/End go to the bounds
PASS 6 PageUp/PageDown move by largeStep (10 steps)
PASS 6 ArrowRight adds one step, Shift+ArrowRight adds largeStep
PASS 6 RTL: ArrowRight does not increase the value
--- 7. DatePicker ---
PASS 7 DatePicker value is an ISO string or [start,end] or null
PASS 7 DatePicker has typed inputs and a format hint
PASS 7 no calendar-component prop: the calendar is composed from Calendar parts inside DatePickerContent
PASS 7 DatePickerOptions carries the whole CalendarOptions set
--- 8. Select keepMounted={false} ---
FAIL 8 keepMounted={false} unmounts the closed Select content — still present at the last sample: {"present":true,"expanded":"false","value":"Vue"}
PASS 8 the selection still applied while unmounted — "Vue"
```

Console during round 2: 34 messages, all Vite/React-DevTools plus one favicon 404 — again **zero
messages from the library**.

## R2-10. Files added in round 2

```
r2.html, r2.jsx, r2-plain.css   the round-2 fixture (?case=popover|position|select-keepfalse|parts)
round2.mjs                      the 61 round-2 assertions
r2-run.log                      round-2 output of the last ./run.sh
type-check/                     the tsc fixture behind R2-4 (select-values.ts, bad.ts, tsconfig.json)
r2-withCss.png, r2-noCss.png, r2-noCssNoArrowBox.png
r2-tall-with.png, r2-tall-none.png    the 24-item comparison at 400x300
bundle-out/position-bundled, bundle-out/position-core-external
```

