# R95-37 Scrollbars — decision record

Date 2026-12-25. Task R95-37. Windows 95 scrollbars cannot be drawn with CSS
`::-webkit-scrollbar` alone: Chrome/Safari style their own bars, Firefox ignores the
pseudo-element. `Scrollbars` draws the bars itself where the browser cannot. This record says
why it is a component, why it overlays, how the mode is detected without SSR mismatch, what is
reused, how interaction works, and what stays open.

## 1. Building block: `<Scrollbars target={ref} variant="default" | "flat" />`

Public (`src/Scrollbars`, root-exported). Placed beside the scrolling element inside a
positioned parent whose padding box matches the target's border box.

| Shape | Why rejected |
| --- | --- |
| Hook (`useScrollbars`) | Does not render the bars; every consumer would build the DOM. |
| Wrapper around children | Must clone targets and changes `ScrollView`/`TextInput` DOM; unusable directly for a self-scrolling textarea. |

It renders a `position:absolute` overlay root (`aria-hidden`, container `pointer-events-none`, bars `pointer-events-auto`), adds no frame/padding/background. Supports `forwardRef`, `as`, CVA variant, `cn()` className last, `displayName`.

## 2. Space reservation

Bars overlay a reserved gutter: add 26px to inline-end padding for visible vertical overflow and
26px to padding-bottom for horizontal (base computed padding + 26; original inline values
restored on cleanup/unmount). Mirrors Chrome's in-box geometry: outer size unchanged, content
reflows narrower, bars vanish when overflow disappears.

Auto-height/auto-width fix: padding reservation snapshots/restores inline `width`/`height` too.
If reserving padding grows a positive-sized auto-height/auto-width target (e.g. rows-based
`TextInput` textarea), the effect pins inline width/height to the pre-padding outer size so it
does not grow (border-box content shrinks); fixed-size targets get no inline size. Probe:
TextInput default/flat 124px tall in css and drawn modes (was 150).

Positioned parent comes from library classes, not the app: `.inset-surface` in
`src/TailwindTheme/components.css` sets `position: relative` (ScrollView root, default TextInput
wrapper) and `createFlatBoxStyles()` includes `relative` (flat TextInput wrapper). No extra
class/element in drawn mode. `.inset-surface` has border 2px + padding 2px and the absolute
containing block is the padding box, so `Scrollbars` gets `style={{ inset: 2 }}` from ScrollView
and default TextInput (flat has inset 0). No extra layout wrapper div (avoids remounting).

## 3. Browser detection and SSR

Internal hook `useScrollbarMode(enabled)` (`src/Scrollbars`): `pending | native | css | drawn`.
Initial state `pending` on server and first client render, so SSR markup for `scrollbars="drawn"`
stays identical to native markup (no extra DOM, no classes added) and hydration warns nothing;
the mount effect adds the overlay only when drawn. Other modes:

| Target | Mode | What happens |
| --- | --- | --- |
| touch only (`!matchMedia('(pointer: fine)').matches`) | `native` | browser bars, neither drawn nor styled; library removes `custom-scrollbar`/`custom-scrollbar-flat` while active |
| fine pointer + `CSS.supports('-moz-appearance', 'none')` | `drawn` | adds `w95-scrollbar-hidden` (`scrollbar-width: none`), draws bars |
| fine pointer + false | `css` | existing `::-webkit-scrollbar`, nothing extra in DOM |

Why not `@supports selector(::-webkit-scrollbar)`: Firefox 151 answered yes without drawing
parts, later limited to a site list (Mozilla dev-platform 2026-03-25; Bugzilla 2057397,
2061547); Firefox 162 answers no. `-moz-appearance` is Gecko-only: Firefox 162 true; Chromium
false (verified locally); Safari expected false (unverified — owner declined check).

The fallback guard in `src/TailwindTheme/components.css` is
`@supports (not selector(::-webkit-scrollbar)) or selector(::-moz-selection)`. A widened guard
written with `-moz-appearance: none` was rewritten by Lightning CSS/Tailwind v4 at build time to
`or (appearance:none)`, true in Chromium 160; it turned on `scrollbar-width: thin`, disabling
the `::-webkit-scrollbar` bars for everyone (including default native). `::-moz-selection` is
Gecko-only and preserved verbatim by Lightning CSS; Chromium `CSS.supports('selector(::-moz-selection)')`
is false (verified in cached Chromium 160), and Firefox supports it in all versions, including
a Firefox that lies about `selector(::-webkit-scrollbar)`. JS mode detection still uses
`CSS.supports('-moz-appearance', 'none')` as the task requires (Firefox true per task; Chromium
verified false).

## 4. Visual reuse

No new tokens or themes. Existing `.custom-scrollbar`/`.custom-scrollbar-flat` rules in
`src/TailwindTheme/components.css` gain comma selectors for the drawn classes (`.w95-scrollbar-track`,
`-thumb`, `-button`, `-corner`, `-v-start/-v-end/-h-start/-h-end`); 26px size, bevels, dotted
hatch, conic arrow wedges, corner and flat variant are declared once in all 60 themes via
`var(--t-*)`. Flat carries over via `<Scrollbars variant="flat">`; `TextInput` multiline passes its
variant, `ScrollView` uses default. RTL: vertical bar inline-end (left); horizontal row reversed
with start arrow right and arrow angles swapped; padding reserved left; scrollLeft normalized
negative-from-right.

In `css` mode `Scrollbars` also adds `custom-scrollbar` (`custom-scrollbar-flat` for flat) for
bare-div consumers; idempotent for `ScrollView`/`TextInput` which already carry them. In `native`
touch mode classes are removed. All class changes are restored on cleanup (original membership
toggled back).

## 5. Interaction

Scrolling stays the browser's (wheel/keyboard/touch/scrollTop/scrollIntoView); the bar reads and
writes position only. Thumb drag: mousedown + window mousemove/mouseup; arrows step 40px on press
and repeat while held (300ms delay, 50ms repeat); track pages toward pointer by visible length
minus 40px (>=1), held repeat 400ms/100ms; never smooth (`behavior: 'instant'`); thumb min 26px;
both axes leave a 26px corner; appears only on overflow and takes its own space. Wheel over bars
forwarded to target (non-passive); bar mousedown `preventDefault` keeps focus on content and
avoids selection; root `aria-hidden`, no tabIndex.

Follows target `ResizeObserver` (guarded, absent in jsdom), `MutationObserver` (subtree
childList/characterData, no attributes so our writes cannot loop), textarea `input`, and a
capture-phase `load` listener on target (`addEventListener('load', onInput, true)`) running the
same `measure()` as `input`: an image or web font inside can change scrollHeight/scrollWidth with
no DOM mutation or target resize, missed by both observers; removed with the matching capture
flag. `input` remeasures (typing changes overflow); load only re-runs `measure()`. Track length is
corner-aware (26px corner subtracted from both tracks and arrow buttons when both bars show).
Padding effect snapshots/restores inline width/height and pins auto-sized targets (section 2).
Scroll listener writes thumb styles directly from refs; React state only for axis visibility,
rtl and mode.

## 6. Testing in jsdom, phase B assets and final checks

jsdom has no ResizeObserver or layout: tests mock `matchMedia`/`CSS.supports` for modes, define `scrollHeight/scrollWidth/clientHeight/clientWidth`, stub `scrollTo`, use fake timers for hold
repeats and window mousemove/mouseup for drag outside. Phase B added `src/Scrollbars/Scrollbars.spec.tsx` and additions to ScrollView/TextInput specs; registered in `test/suites.ts` (42 spec files = 41 prior + Scrollbars).
Default `scrollbars="native"` is byte-identical; `check:visual` defaults untouched. Phase B added stories (`src/Scrollbars/Scrollbars.stories.tsx`: ScrollView drawn, plain div, multiline TextInput
drawn and flat, both directions with corner; registered in `.storybook/main.ts`), README `## Scrollbars` section with positioned-parent warning and example, `scripts/api-surface.json` additions
(`Scrollbars`, `ScrollbarsProps`, `ScrollbarsVariant`), and a Scrollbars import (ESM) size-limit entry following MessageBox. Phase B gates green: typescript/lint/test exit 0 (43 test files, 724 tests), `check:migration` exit 0 (30/30 families, compiler scope 174 src files, leakage PASSED).

Phase C checks all exit 0: build; `check:api` (Supported 60 values/69 types, Additions 23 names = 6 values/17 types, Replacements 4 absent, Pending 0); size (Button 9.83/10 kB, MessageBox 12.2/14 kB,
Scrollbars 11.97/14 kB, styles.css 11.4/12 kB unchanged limit, themes/blue 423/600 B, fonts 156/300 B); `check:themes`; `check:migration` 30/30, compiler 174 src files, leakage
PASSED; lint; typescript; test (43 files, 725 tests); `build-storybook`; `check:package`; `check:consumer`; `check:tree-shaking` (Button-only 9916 B gzip); `check:publint`; `check:attw`;
`check:visual` (179 cases, 17 stages, 59 themes, 0 unexpected, 81 recorded exceptions, PASS); `check:visual:self-test` (18 PASS, 0 FAIL).

Probe: `tasks/decisions/probes/r95-37/` (`vite.config.mjs`, `index.html`, `main.jsx`, `run.mjs`, `RESULTS.md`, `measurements.json`, 12 PNGs `<theme>-{css,drawn,pair,diff}.png` for
original/candy/windows1). `node tasks/decisions/probes/r95-37/run.mjs` exit 0, 156/156 assertions PASS at Chromium 160.0.8195.19; headless needs Playwright `ignoreDefaultArgs:['--hide-scrollbars']`.
Css mode has native 26px CSS bars + 26px gutter, no overlay; drawn overlay aligned; TextInput heights equal; pixel diffs css-vs-drawn original 2111 px 0.21%, candy 2093 0.21%, windows1 1102 0.11%
(all inside probe targets). Remaining css-vs-drawn differences (real findings, not hidden): native CSS thumbs shorter because native uses gutter-reduced client size (e.g. ScrollView v 29 vs 32, h 87 vs
95; bare v 32 vs 36, h 92 vs 100); ~1px arrow-wedge rasterization differences; native bars inside `.inset-surface` sit under wrapper `:before` border/inset shadow while drawn overlay z-10 sits above (top
rows darker); flat variant native CSS outlines outer right/bottom edge of bar across track/corner (100 flat-dark px in css corner vs 0 drawn) while drawn outlines only thumb/button; otherwise
track/bevels/corner/alignment match.

## 7. Verification reduction and owner Firefox hand test

"Pictures of both in the task comment" is reduced to Chrome-side screenshots in three themes
(original + two others) in the final phase; the Firefox side becomes an owner hand test. Agents
never open Firefox (this agent never opened it). Recipe: start Storybook or demo page; screenshots:
`/Applications/Firefox.app/Contents/MacOS/firefox --headless --no-remote --profile <new empty
folder> --window-size=1200,800 --screenshot <file.png> <url>`; put
`user_pref("ui.useOverlayScrollbars", 0);` in `user.js` in that throwaway profile so bars show.
Look for: 26px bevel/arrows/dotted track/corner, flat variant, vertical / horizontal / both,
RTL, no native bar, space reserved, toggle sizes. Hand steps: drag thumb past bar edge, hold
arrow/track repeat, focus stays in textarea, no selection, wheel over bar. Agent probe
screenshots for owner reference: `tasks/decisions/probes/r95-37/{original,candy,windows1}-{css,drawn,pair,diff}.png`.

## 8. Deliberately out of scope / open items

- Out of scope (unchanged): no page-wide scrollbar stylesheet, no `Select`/`Table` changes, no new look.
- Done phase A: component-status adds `Scrollbars` to migrated (`FAMILY_TOTAL` 30).
- Done phase B: `check:migration` 30/30, stories, specs, README, api surface, size entry.
- Done phase C: build, full check set, probe, Chrome screenshots in three themes (see sections 6-7).
- Open: Review handover pending.
- Open: owner Firefox-side verification — owner reviewed Firefox rendering via Storybook and reports the drawn scrollbars "looks really good"; `-moz-appearance` detection in Firefox 162, RTL and drag/hold hand steps remain owner hand test pending.
- Owner-declined (2026-12-25): Safari console check declined ("doesn't care to spend 30s on Safari"); `CSS.supports('-moz-appearance', 'none')` and `selector(::-moz-selection)` guard expected false. Residual risk minimal: per spec `CSS.supports` returns false for unknown properties, Chromium 160 verified false, `-moz-appearance` is Gecko-only. Risk accepted by owner.
