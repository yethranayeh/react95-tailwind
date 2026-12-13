# Radix baseline probe — results

Scratch dir: `/private/var/folders/yb/znlqj18n7236xtksw69350l40000gn/T/opencode/r95-7-probe/radix`
Date: 2026-12-13. Nothing outside this directory was written; the target repo was not touched.

Everything below is measured by `probe.mjs` against a real headless Chrome, not quoted from docs.
Raw console output of the run that produced this file: `probe-output.txt` (also `run-stdout.log`).

## Environment

| item | value |
| --- | --- |
| Chrome (via `executablePath`, `headless: true`) | 159.0.8154.58 |
| Node | v26.13.0 |
| npm | 11.20.0 |
| Vite | 8.4.2 (rolldown backend) |
| playwright-core | 1.66.0 |

### Resolved versions (`npm ls --depth=0`, verbatim)

```
r95-radix-probe@ /private/var/folders/yb/znlqj18n7236xtksw69350l40000gn/T/opencode/r95-7-probe/radix
├── @radix-ui/react-popover@1.3.4
├── @radix-ui/react-select@2.4.4
├── playwright-core@1.66.0
├── react-dom@19.3.1
├── react@19.3.1
└── vite@8.4.2
```

### Check summary

`59 passed, 0 failed, 59 total` (exit 0). Two assertions were **reworded** after the first run
because their initial expectation was falsified by the measurement — see
"Expectations that were wrong" at the end; the raw evidence is unchanged and quoted there.

---

## Probe A — positioning at a viewport edge

Viewport 800x600. Trigger `position: fixed; right: 8px; bottom: 8px; width: 100px; height: 32px`.
Content `side="bottom" align="start"`, `width: 240px; height: 180px; box-sizing: border-box`.
Screenshot: `edge.png` (800x600, content sits above the trigger, flush to the right edge).

### Raw numbers at open (800x600)

```
viewport           800 x 600
trigger rect       left 692, top 560, right 792, bottom 592   (100 x 32)
content rect       left 560, top 380, right 800, bottom 560   (240 x 180)
fully on screen    true (all four edges inside the viewport)
data-side          "top"          <- requested "bottom", flipped
data-align         "start"
role               "dialog"
data-state         "open"
content tabindex   "-1"
```

Content keeps its requested 240x180: Radix neither shrinks nor clips it (no `max-height`,
`overflow: visible`). It is placed 180px above the trigger, bottom edge exactly at the trigger's
top edge (`sideOffset` 0).

**Alignment is not where `data-align` says it is.** With `align="start"` the content's left edge
would be 692 and its right edge 932, i.e. 132px past the viewport. Floating-ui's `shift` middleware
moved it to left 560 (exactly −132px) to keep it on screen, while `data-align` still reports
`"start"`. The presentational attribute describes the requested alignment, not the placed rect;
`--radix-popper-transform-origin: 0% 180px` is the shifted origin.

### Popper wrapper (`data-radix-popper-content-wrapper`)

Inline style, exactly:

```css
position: fixed;
left: 0px;
top: 0px;
transform: translate(560px, 380px);
min-width: max-content;
--radix-popper-transform-origin: 0% 180px;
z-index: auto;
--radix-popper-available-width: 800px;
--radix-popper-available-height: 560px;
--radix-popper-anchor-width: 100px;
--radix-popper-anchor-height: 32px;
```

Computed: `position: fixed`, `transform: matrix(1, 0, 0, 1, 560, 380)`, `left/top: 0px`,
**`will-change: auto`** (Radix sets no GPU hint), `pointer-events: auto`, `z-index: auto`.

Content computed: `position: static`, `transform: none`, `will-change: auto`,
`max-height: none`, `overflow-y: visible`.

### CSS variables Radix writes

On the wrapper (inline):

```
--radix-popper-transform-origin: 0% 180px
--radix-popper-available-width: 800px
--radix-popper-available-height: 560px
--radix-popper-anchor-width: 100px
--radix-popper-anchor-height: 32px
```

On the content (inline, re-namespaced `var()` references), with computed values:

```
--radix-popover-content-transform-origin: var(--radix-popper-transform-origin)  -> 0% 180px
--radix-popover-content-available-width:  var(--radix-popper-available-width)   -> 800px
--radix-popover-content-available-height: var(--radix-popper-available-height)  -> 560px
--radix-popover-trigger-width:            var(--radix-popper-anchor-width)      -> 100px
--radix-popover-trigger-height:           var(--radix-popper-anchor-height)     -> 32px
```

### DOM Radix adds to `document.body`

Body before open: `div#root`, `script` (fixture). The only elements appended are two focus guards and
one merged portal/popper wrapper; `#root` itself only changes the trigger's own attributes:

```html
<span data-radix-focus-guard="" tabindex="0"
      style="outline: none; opacity: 0; position: fixed; pointer-events: none;"></span>

<!-- portal + popper merged into ONE element (Portal uses asChild, no extra plain div) -->
<div data-radix-popper-content-wrapper=""
     style="position: fixed; left: 0px; top: 0px; transform: translate(560px, 380px);
            min-width: max-content; --radix-popper-transform-origin: 0% 180px; z-index: auto;
            --radix-popper-available-width: 800px; --radix-popper-available-height: 560px;
            --radix-popper-anchor-width: 100px; --radix-popper-anchor-height: 32px;">
  <div data-side="top" data-align="start" data-state="open" role="dialog" id="content" tabindex="-1" ...>
</div>

<span data-radix-focus-guard="" tabindex="0"
      style="outline: none; opacity: 0; position: fixed; pointer-events: none;"></span>
```

Nothing else: no new head `<style>`, `document.body` keeps no attributes and no inline style,
no sibling gets `aria-hidden` or `inert` (non-modal default). `#root`'s markup changes only
because the trigger's own attributes change.

Trigger attributes while open:

```
type="button" aria-haspopup="dialog" aria-expanded="true" data-state="open"
aria-controls="radix-_r_0_" data-radix-popper-side="top" data-radix-popper-align="start"
```

(`aria-controls` and the two `data-radix-popper-*` attributes exist only while open.)

### Focus at open

`document.activeElement` = `input#inside-input` — the first focusable descendant, not the content
div (content has `tabindex="-1"` and only receives focus when it has no focusable children).

### Resize while open (400x300)

```
viewport      400 x 300
content rect  left 160, top 80, right 400, bottom 260   (240 x 180)
data-side     "top"
fully on screen  true
wrapper       transform: translate(160px, 80px)
              --radix-popper-available-width: 400px
              --radix-popper-available-height: 260px
              --radix-popper-anchor-width: 100px
```

Content stays open and repositions on resize (floating-ui autoUpdate), still flipped to `top`,
still 240x180.

### Tab behaviour while open (non-modal)

8 presses of Tab, viewport 400x300, focused element after each:

```
button#inside -> input#inside-input -> button#inside -> input#inside-input -> button#inside
-> input#inside-input -> button#inside -> input#inside-input      (popover open throughout)
```

Keyboard focus cycles inside the popover and never leaves it. See Probe B.

---

## Probe B — focus and dismissal

Trigger in normal flow, content 240x120 containing `input#inside-input` then `button#inside`;
page also has `#before`, `#before-input`, `#link`, `#outside`.

| step | active element | content | trigger attrs |
| --- | --- | --- | --- |
| before open | `body` | absent | `data-state=closed`, `aria-expanded=false` |
| after open | `input#inside-input` | present | `data-state=open`, `aria-expanded=true`, `aria-controls=radix-_r_0_` |
| after Escape | `button#trigger` | absent | `data-state=closed`, `aria-expanded=false`, `aria-controls=null` |
| after outside press (`#outside`) | `button#outside` | absent | closed, `aria-expanded=false` |
| after second trigger press | `button#trigger` | absent | closed, `aria-expanded=false` |
| 6x Tab from `input#inside-input` | input -> button -> input -> button -> input -> button | **still present** | still `open` |
| programmatic `#before.focus()` | `button#before` | **absent** | closed |

- **Escape**: closes, focus returns to the trigger, `data-state`/`aria-expanded` restored.
- **Outside press**: closes, but focus goes to the pressed element, **not** back to the trigger.
- **Second trigger press**: closes and focuses the trigger (the trigger's own handler).
- **Tab out**: impossible. Tab cycles inside the content and the popover never closes, so the
  documented "focus outside dismisses" path cannot be reached with the keyboard.
- **Programmatic focus outside**: does dismiss (the focus-out path itself works).
- **Plain content (no focusable children)**: focus after open is the content div itself
  (`div#content`); 3x Tab keeps focus on `div#content` and the popover stays open — Tab is
  swallowed (`event.preventDefault()` in FocusScope when the scope has no tabbable edges).
- **Focus guards**: two `span[data-radix-focus-guard][tabindex="0"]` are in the body while open
  (fixed, opacity 0, pointer-events none). They are real tab stops in the document.

Non-modal (default): `aria-hidden` list empty, `inert` list empty, `body` untouched, head style
count unchanged (1, the fixture's own). The rest of the page stays interactive.

Modal variant (`modal` prop), while open:

```
body attrs        data-scroll-locked="1"  style="pointer-events: none;"
head style count  1 -> 2   (react-remove-scroll injects .with-scroll-bars-hidden / body[data-scroll-locked])
aria-hidden       ["span", "div#root", "span"]      (siblings hidden; spans are the focus guards)
inert             []
focus guards      2
```

So `modal` is where scroll lock / sibling hiding / body `pointer-events: none` come from; it is
opt-in for Popover.

---

## Probe C — Select on touch

Context `{ viewport: 400x700, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }`.
Select with 6 items (`apple, banana, cherry, redwood, blueberry, raspberry`), inside a `<form>`,
`name="fruit"`, default `position` (item-aligned).

### Tap flow

```
page.tap('#trigger')   -> open, data-state=open
page.tap('#item-cherry') -> closed, value "cherry", trigger text "Cherry",
                            focus button#trigger, FormData { fruit: "cherry" }
```

Content while open:

```
role="listbox"  id="content"  data-state="open"  dir="ltr"  tabindex="-1"
style="box-sizing: border-box; max-height: 100%; pointer-events: auto; display: flex;
       flex-direction: column; outline: none; ..."
```

Wrapper (item-aligned positioning; no `data-radix-popper-content-wrapper` in this mode):

```css
display: flex; flex-direction: column; position: fixed;
min-width: 138.625px; left: 61.375px; top: 0px; height: 152px;
margin: 10px 0px; min-height: 125px; max-height: 680px; z-index: auto;
```

Content rect: `left 61.375, top 10, right 200, bottom 161.34` (138.625 x 151.34) — width tracks
the trigger, height is computed to fit the viewport (`min-height: 125px`, `max-height: 680px`,
`margin: 10px 0`).

Ancestor chain: `div#content > div (position: fixed) > body` — i.e. body-level via `Select.Portal`.

Focus after opening: `div#item-apple`, `role="option"`, `tabindex="-1"`, `data-highlighted=""`,
`data-radix-collection-item=""`, `aria-labelledby="radix-_r_7_"`.

Select's side effects while open (default, no modal prop exists for Select):

```
body attrs        data-scroll-locked="1"   style="pointer-events: none;"
head styles       1 -> 2 (react-remove-scroll)
aria-hidden       ["span", "div#root", "select", "span"]
focus guards      2
inline <style>    inside #content: [data-radix-select-viewport]{scrollbar-width:none;...}
```

No console warnings or errors (only Vite's `[vite] connecting/connected` debug lines and React's
DevTools info line).

### Hidden native `<select>`

Present whenever the select is inside a `<form>` (or given a `form` id). Exact markup:

```html
<select aria-hidden="true" tabindex="-1" name="fruit"
        style="position: absolute; border: 0px; width: 1px; height: 1px; padding: 0px;
               margin: -1px; overflow: hidden; clip: rect(0px, 0px, 0px, 0px);
               white-space: nowrap; overflow-wrap: normal;">
  <option value=""></option>
  <option value="apple">Apple</option> ... 6 items
</select>
```

- 7 options: one empty placeholder (only while the value is empty and no empty option is supplied)
  plus one per `Select.Item` via `Select.ItemText`.
- Participates in `FormData`: `{ fruit: "" }` before, `{ fruit: "cherry" }` after; it mirrors
  `value` on selection and listens for form `reset`.
- Not focusable (`tabindex=-1`) and `aria-hidden`, so it never appears to the user.
- **Outside a `<form>`: no `<select>` is rendered at all** (measured 0).
- Radix also `aria-hidden`s this select while the list is open (it appears in the aria-hidden list).

### Keyboard flow

```
focus #trigger, Enter        -> open; focus div#item-apple (first option)
type "re" (delay 40ms)       -> highlighted: item-redwood ("Redwood"), active element div#item-redwood
                                aria-activedescendant: null (attribute absent everywhere)
Enter                        -> closed, value "redwood", trigger text "Redwood", focus button#trigger
```

So Select uses **real DOM focus on items** (roving `tabindex=-1`), not `aria-activedescendant`.
Typeahead is prefix-based over item text.

CSS variables: in the default `item-aligned` mode **no `--radix-select-*` variables are written**
(content and wrapper inline styles contain none). `position="popper"` was not probed here; in that
mode the source re-namespaces the popper variables (`--radix-select-content-available-height` etc.),
which is expected but not measured in this run.

### Without `<Select.Portal>`

Still opens; chain becomes `div#content > div > div#formwrap > div#root > body`, wrapper still
`position: fixed`, and `aria-hidden` is applied to `button#trigger`, `input#after`, `div#val`,
`span` — i.e. Radix hides your own trigger/siblings when the content is not portalled out.

---

## Probe D — bundle cost

Two requested library builds, `format: 'es'`, `target: 'es2020'`, React/ReactDOM external,
minified. Gzip = `node:zlib gzipSync(level 9)`.

Minifier note: Vite 8 no longer bundles esbuild; `minify: 'esbuild'` fails with
`Failed to load transformWithEsbuild … requires esbuild to be installed separately`. These builds
use `minify: 'oxc'` (Vite 8's default). Rolldown also prints `MODULE_LEVEL_DIRECTIVE` warnings for
the `"use client"` directives in Radix dist files; they are warnings only, build exits 0.

### (1) Popover, only `Popover, PopoverTrigger, PopoverContent`

```
popover.min.js    raw 88,651 bytes    gzip 26,737 bytes   (one JS file)
```

Supplementary build (not requested, but real usage needs it): same entry **plus `PopoverPortal`**
→ `89,431 raw / 26,898 gzip` (+780 raw, +161 gzip). Without the Portal export the portal module is
tree-shaken out entirely, which is why the requested build has no `@radix-ui/react-portal`.

Top module contributions in the requested build (pre-minify bytes each, sum > raw because of
minification):

```
@floating-ui/core                     19,547
@floating-ui/dom                      18,333
@radix-ui/react-dismissable-layer     12,852
react-remove-scroll                   12,101
@radix-ui/utils                       10,434
@radix-ui/react-focus-scope            9,644
@radix-ui/react-popover                9,325
@radix-ui/react-popper                 8,745
@floating-ui/utils                     8,450  (3,693 + 4,757)
@floating-ui/react-dom                 6,773
@radix-ui/react-presence               5,546
@radix-ui/react-slot                   5,206
@radix-ui/react-context                4,031
react-remove-scroll-bar                3,816
... (use-sidecar 2,270, react-style-singleton 1,531, tslib 1,038, ...)
```

`@floating-ui/*` inlined: **core 1.8.0, dom 1.8.0, react-dom 2.1.9, utils 0.2.12**
(≈53.1 KB of the 88.7 KB raw). The popover also carries the remove-scroll stack —
`react-remove-scroll` 12,101 + `-bar` 3,816 + `react-style-singleton` 1,531 + `use-sidecar` 2,270 +
`get-nonce` 209 = **≈19.7 KB raw** — plus `@radix-ui/utils/aria-hidden` 7,317, even though `modal`
is never used in this build.

### (2) Select family

Entry exports `Select, SelectTrigger, SelectValue, SelectContent, SelectViewport, SelectItem,
SelectItemText, SelectItemIndicator, SelectGroup, SelectLabel, SelectSeparator, SelectIcon,
SelectArrow, SelectScrollUpButton, SelectScrollDownButton, SelectPortal`.

```
select.min.js     raw 124,304 bytes   gzip 35,957 bytes   (one JS file)
```

Top contributions:

```
@radix-ui/react-select             45,313
@floating-ui/core                   19,551
@radix-ui/react-collection          18,853
@floating-ui/dom                    18,333
@radix-ui/react-dismissable-layer   12,852
react-remove-scroll                 12,101
@radix-ui/utils                     10,990
@radix-ui/react-popper               9,963
@radix-ui/react-focus-scope          9,667
@floating-ui/utils                   8,452
@floating-ui/react-dom               6,773
... (@radix-ui/react-portal 695, visually-hidden 287, direction 479, arrow 643, ...)
```

`@floating-ui/*` inlined: same four packages. `react-remove-scroll` etc. also present.

Both builds keep `react`, `react-dom`, `react-dom/client`, `react/jsx-runtime` external (asserted:
no module id from those packages appears in either chunk).

### Installed sizes (`du -sh`)

```
192K   node_modules/@radix-ui/react-popover
160K   node_modules/@radix-ui/react-popper
508K   node_modules/@radix-ui/react-select
240K   node_modules/@floating-ui/core
196K   node_modules/@floating-ui/dom
 84K   node_modules/@floating-ui/react-dom
108K   node_modules/@floating-ui/utils
300K   node_modules/react-remove-scroll
112K   node_modules/react-remove-scroll-bar
```

(Sizes include `.d.ts`/source maps shipped in the packages.)

### Dependency tree

Production tree (`npm ls --omit=dev --all --json`), root included:

```
unique packages 40      tree edges 176      max depth 6
depth 1: 4   (react, react-dom, @radix-ui/react-popover, @radix-ui/react-select)
depth 2: 22
depth <=2: 26
deepest chain: react-popover > react-popper > @floating-ui/react-dom > @floating-ui/dom
               > @floating-ui/core > @floating-ui/utils   (depth 6)
```

Subtree from each radix package, resolved from the installed `package.json` files
(`npm ls --all` flattens deduped nodes and would under-count):

```
@radix-ui/react-popover: 30 unique, depth1 15, depth2 10, depth<=2 25, max depth 5
@radix-ui/react-select:  33 unique, depth1 19, depth2  9, depth<=2 28, max depth 5
union of both:           33 unique
```

(The npm tree counts auto-installed peer deps such as `@types/react`/`@types/react-dom`; the
subtree walk follows `dependencies` only, which is what actually ships in a bundle.)

Union (33): `@floating-ui/core@1.8.0, @floating-ui/dom@1.8.0, @floating-ui/react-dom@2.1.9,
@floating-ui/utils@0.2.12, @radix-ui/react-arrow@1.1.20, @radix-ui/react-collection@1.2.3,
@radix-ui/react-compose-refs@1.1.7, @radix-ui/react-context@1.3.2,
@radix-ui/react-direction@1.2.2, @radix-ui/react-dismissable-layer@1.2.4,
@radix-ui/react-focus-guards@1.2.2, @radix-ui/react-focus-scope@1.3.4,
@radix-ui/react-id@1.1.6, @radix-ui/react-popper@1.4.3, @radix-ui/react-portal@1.2.3,
@radix-ui/react-presence@1.1.13, @radix-ui/react-primitive@2.2.3, @radix-ui/react-slot@1.5.3,
@radix-ui/react-use-callback-ref@1.1.7, @radix-ui/react-use-controllable-state@1.3.3,
@radix-ui/react-use-effect-event@0.0.7, @radix-ui/react-use-layout-effect@1.1.6,
@radix-ui/react-use-size@1.1.7, @radix-ui/react-visually-hidden@1.2.16, @radix-ui/utils@0.0.5,
detect-node-es@1.1.0, get-nonce@1.0.1, react-remove-scroll-bar@2.3.9,
react-remove-scroll@2.7.2, react-style-singleton@2.2.3, tslib@2.9.1, use-callback-ref@1.3.3,
use-sidecar@1.1.3`

---

## Hard constraints for a Win95-styled library

1. **Portals are not optional for a well-behaved popover.** Content mounts in
   `body > div[data-radix-popper-content-wrapper]` (Portal `asChild` merges into the popper
   wrapper; there is no extra plain portal div). The wrapper is `position: fixed` and
   transform-placed. Any Win95 theming done with ancestor selectors, CSS custom properties set on a
   theme root other than `:root`, or stacking contexts will not reach portalled content; apply the
   theme class/vars on the content element itself. Conversely, an ancestor `transform`/`filter`
   cannot break the fixed wrapper (but it would break a non-portalled Select).
2. **Tab is trapped.** Both modal and non-modal popovers swallow Tab and loop focus inside the
   content; with no tabbable children Tab is prevented outright and focus stays on the content div.
   Keyboard focus can only leave via Escape. A hand-written list/tooltip keyboard model that expects
   Tab to move to the next control will fight this and must either intercept Tab itself or accept
   that the surface is modal for the keyboard.
3. **Focus restore is asymmetric.** Escape and second-trigger-press return focus to the trigger;
   outside press leaves focus on whatever was clicked; programmatic focus-out dismisses without
   returning focus. Any "focus the toolbar again after close" behaviour has to be implemented.
4. **Opening focuses the first focusable descendant** (or the content div when there is none), so a
   popover whose first child is a text input will steal focus on open unless `onOpenAutoFocus` is
   cancelled.
5. **Element roles are dialog-shaped.** Content is `role="dialog"`, trigger is
   `aria-haspopup="dialog"`; `aria-controls` exists only while open; the trigger also gets
   `data-radix-popper-side`/`-align`. A tooltip or menu surface inherits dialog semantics unless
   overridden.
6. **Two body-level focus guards** (`span[tabindex="0"]`, fixed, opacity 0) are always present while
   open. Body-wide resets that hide spans or kill focus outlines can interfere with them, and they
   are extra tab stops in the document.
7. **Non-modal is the popover default**: no scroll lock, no `aria-hidden`/`inert`, body untouched —
   the desktop stays interactive and clicking elsewhere dismisses. `modal` adds react-remove-scroll
   (`body[data-scroll-locked]`, `pointer-events: none`, injected `<style>`), hides siblings with
   `aria-hidden`, and traps Tab. Pick deliberately; `modal` is the one that "blocks the desktop".
8. **Select is always modal**: body scroll lock + `pointer-events: none`, `aria-hidden` on sibling
   nodes (the whole `#root`, which contains the trigger) plus the hidden native select's own
   `aria-hidden`, two focus guards, an injected head `<style>` and a per-instance `<style>` inside
   the content for viewport scrollbars. There is no non-modal Select.
9. **Select needs a `<form>` (or `form` prop) to participate in forms**: only then is the hidden
   native `<select>` rendered (`aria-hidden`, `tabindex=-1`, visually hidden, mirrors name/value/
   options, listens for `reset`). Without a form there is no native element at all, so native
   validation/autofill hooks are absent by default. The native select is `aria-hidden` — screen
   readers see only the listbox.
10. **Select keyboard model is roving real focus**, not `aria-activedescendant` (the attribute is
    never written). Items are `tabindex="-1"` divs with `role="option"`; typeahead is prefix text
    matching. Item-aligned positioning computes its own wrapper height (`min-height: 125px`,
    `max-height: 680px`, `margin: 10px 0`) and width from the trigger — a fixed-row Win95 list must
    override that or use `position="popper"`.
11. **Sizing/positioning is CSS-variable driven and unopinionated**: Radix sets no padding,
    background, border, max-height or overflow on the content (the probe's yellow box and border
    come from the fixture's own inline style). Radix exposes
    `--radix-popover-content-available-height` (560px at 800x600, 260px at 400x300) and the popper
    anchor/available variables; enforcing `max-height`/`overflow: auto` is the consumer's job.
    `data-side`/`data-align` describe the requested placement, not the final rect: collision `shift`
    moved the edge case 132px sideways while `data-align` still read `start`.
12. **No `will-change`** is set (`auto`) and the wrapper is `z-index: auto`; placement is a
    `transform: translate()` on a fixed wrapper. Stacking is DOM-order/portal-order, so Win95 window
    z-order must be handled outside Radix.
13. **Bundle floor**: ~27 KB gzip for three popover parts, ~36 KB gzip for the Select family, each
    inlining all four `@floating-ui` packages. The popover also ships ~19.7 KB (pre-minify) of the
    react-remove-scroll stack (`react-remove-scroll`, `-bar`, `react-style-singleton`, `use-sidecar`)
    plus ~7.3 KB of `@radix-ui/utils/aria-hidden`, even when `modal` is never used. 33 transitive
    packages for the pair, 40 in the production tree, max depth 6.

---

## Expectations that were wrong (kept honest)

Two runs produced FAILs; all four were my hypotheses, not probe breakage. Verbatim:

```
FAIL A11 non-modal popover does not trap Tab inside the content  [seq=button#inside -> input#inside-input -> button#inside -> input#inside-input -> button#inside openAtEnd=true]
FAIL B10 tabbing out of the content closes the popover  [{"from":"input#inside-input","to":"button#inside","toInContent":true,"open":true},{"from":"button#inside","to":"input#inside-input","toInContent":true,"open":true},...]
FAIL B18 with no focusable content, Tab does not cycle inside it  [{"active":"div#content","open":true},{"active":"div#content","open":true},{"active":"div#content","open":true}]
FAIL B19 leaving the plain content closes the popover  [{"active":"div#content","open":true},...]
```

Cause: `FocusScope` is mounted with `loop: true` and, in `react-focus-scope@1.3.4`, calls
`event.preventDefault()` on Tab when the scope has no tabbable edges; with tabbable edges it wraps
last→first. The assertions were reworded to pin the measured behaviour ("Tab cycles inside … cannot
leave", "focus stays on the content"). The raw sequences above are the evidence.

The focus-out dismissal code path does exist and works (B17), it is simply unreachable with Tab.

## Known noise / limitations

- Rolldown prints `MODULE_LEVEL_DIRECTIVE` warnings for `"use client"` in Radix dist files on every
  build. Harmless; exit code 0; sizes unaffected.
- Sizes are oxc-minified (Vite 8 default). Byte-identical results with esbuild-minified builds are
  not guaranteed; gzip figures are from `zlib` level 9 on the emitted file.
- `du -sh` includes type declarations and source maps shipped in the packages.
- All measurements are Chrome 159 on macOS arm64; numbers are from the final run.
  Positions are floats (`61.375`) because widths are measured, not integer-aligned.
- Radix versions are the latest resolved at probe time (`@radix-ui/react-popover@1.3.4`,
  `@radix-ui/react-select@2.4.4`); the focus-loop behaviour belongs to `react-focus-scope@1.3.4`
  and may differ in older 1.x lines.

## Reproduce

```
cd /private/var/folders/yb/znlqj18n7236xtksw69350l40000gn/T/opencode/r95-7-probe/radix
npm install          # already installed
./run.sh             # starts vite on :5199, runs probe.mjs, stops vite
```

`run.sh` writes the full console log to `probe-output.txt` and the Popper-edge screenshot to
`edge.png`. Files: `index.html`, `src/main.jsx` (fixture), `probe.mjs`, `run.sh`,
`vite.config.js`, `vite.lib-*.config.js`, `lib-plugin.js`, `src/lib-*.js`.
