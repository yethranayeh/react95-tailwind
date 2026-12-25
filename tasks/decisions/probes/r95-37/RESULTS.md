# R95-37 — scrollbar probe: CSS mode vs forced-drawn mode (Chromium)

Real Chromium driving the fork's `ScrollView`, `TextInput` (default + flat) and `Scrollbars`
from `src/index`, each with real two-axis overflow, in `css` mode and forced-`drawn` mode.
Rerun after the CSS `@supports` guard fix and the drawn-mode auto-height padding pin.

## Toolchain

- Node v26.13.0, vite 8.4.3, playwright 1.66.0
- Chromium **160.0.8195.19** (cached Playwright Chromium, headless, macOS arm64)
- Viewport for every context: **1000×1000** (`documentElement.scrollHeight` = 1000 in all runs)
- Launch: `chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] })`. Playwright adds
  `--hide-scrollbars` by default in headless mode, which suppresses ALL native scrollbars
  (`::-webkit-scrollbar` included) and made the earlier probe report a bar-less css mode for a
  reason unrelated to the app. Without that flag, css mode paints the 26px native CSS bars.

## How to run

```
node tasks/decisions/probes/r95-37/run.mjs
```

Builds with `vite.config.mjs` (Vite root = repository root so `@tailwindcss/vite` scans `src/`;
output to `$TMPDIR/r95-37-probe-out`), serves it from a throwaway `127.0.0.1` port, and drives
Chromium for 3 themes × 2 modes. Prints PASS/FAIL per assertion plus measurements, bar-strip
pixel evidence and pixel diffs; last line **`156/156 assertions PASS`**. Exit 0 all pass,
1 on assertion failure.

Modes:
- `css`: normal Chromium (`CSS.supports('-moz-appearance','none')` = false) → `useScrollbarMode`
  picks `css`; `matchMedia('(pointer: fine)')` was **true** in headless. Target gets
  `.custom-scrollbar` (and `.custom-scrollbar-flat`), no overlay DOM.
- `drawn`: `context.addInitScript` wraps `CSS.supports` so `-moz-appearance` queries return true
  (all other calls delegate) → mode `drawn`; target gets `.w95-scrollbar-hidden` and an
  `aria-hidden="true"` overlay with `.w95-scrollbar-track` / `-thumb` / `-button` / `-corner`.

## Theme picks (and why they are distinct)

| theme | material | canvas | border-dark / -lightest | note |
| --- | --- | --- | --- | --- |
| `original` | `#c6c6c6` | `#ffffff` | `#848584` / `#fefefe` | classic gray baseline (measured material `rgb(198,198,198)`) |
| `candy` | `#E5A4CB` | `#EFF1F3` | `#d1579e` / `#EFF1F3` | pink material `rgb(229,164,203)`; theme colors visibly change bars/corner |
| `windows1` | `#ffffff` | `#ffffff` | `#000000` / `#ffffff` | pure black/white 1.0 palette, inverted-looking bevels |

`data-theme` on `document.documentElement` switches the palette; drawn corner background is
`rgb(198,198,198)` (original), `rgb(229,164,203)` (candy), `rgb(255,255,255)` (windows1) and the
CSS screenshots show the same palette in the native bars.

## Page content (`main.jsx`)

1. `ScrollView scrollbars='drawn'` 320×180, 26 nowrap rows in a 460px block.
2. `TextInput multiline scrollbars='drawn' rows={6} wrap='off'` (default variant, width 360) with
   18 long lines of `win95scrollbar` tokens.
3. `TextInput multiline variant='flat' scrollbars='drawn' rows={6} wrap='off'` inside a cutout
   box (`padding: 1rem`, width 360, `background: var(--t-canvas)`).
4. Bare div: wrapper `position: relative; 320×180`, target `100%×100% overflow: auto padding: 8`,
   420px nowrap block + 26 rows, plus `<Scrollbars target={ref} />`.

`styleReset` is appended as a document-level `<style>`; `src/global.css` is imported (same as
`test/visual/fork/main.jsx`).

## Files

- `vite.config.mjs`, `index.html`, `main.jsx`, `run.mjs`
- `original-css.png`, `original-drawn.png`, `original-pair.png` (css left | drawn right), `original-diff.png`
- `candy-css.png`, `candy-drawn.png`, `candy-pair.png`, `candy-diff.png`
- `windows1-css.png`, `windows1-drawn.png`, `windows1-pair.png`, `windows1-diff.png`
- `measurements.json` (full DOM boxes, guard/palette, and css bar-strip pixel evidence)

## Verified behavior after the fixes

### Guard and css mode

- Built `dist/styles.css` preserves `@supports (not selector(::-webkit-scrollbar)) or selector(::-moz-selection)`.
- Measured in Chromium 160: `CSS.supports('selector(::-webkit-scrollbar)')` = **true**,
  `CSS.supports('selector(::-moz-selection)')` = **false**, the combined guard = **false**.
  Computed `scrollbar-width` is `auto` (not `thin`, not `none`) on all 4 probes in css mode;
  drawn mode computes `none` with `.w95-scrollbar-hidden`.
- All 4 probes in css mode: no overlay DOM, `.custom-scrollbar` class present, native 26px
  classic scrollbar gutter on both axes (offsetWidth-clientWidth = offsetHeight-clientHeight =
  **26×26**; none had `border`, so no border adjustment was needed).
- CSS bars actually paint: in every probe/theme the cropped 26px right/bottom strips contain the
  expected palette pixels (e.g. original ScrollView vertical 26×146 strip: material 1726,
  border-lightest 1025, border-dark 232, border-light 233, material-text 379; corner 625/676
  material). Flat probes use canvas 1598 / flat-light 240 / flat-dark 616 in the vertical strip
  and corner material 576 + flat-dark 100.

### css vs drawn geometry (original; candy/windows1 identical boxes, only colors change)

| probe | target rect (same in both modes) | css offset / client / scroll | css pad R/B | drawn offset / client / scroll | drawn pad R/B |
| --- | --- | --- | --- | --- | --- |
| ScrollView | x20 y85.5 312×172 | 312×172 / 286×146 / 771×476 | 4/4 | 312×172 / 312×172 / 771×502 | 30/30 |
| TextInput default | x20 y309 352×124 | 352×124 / 326×98 / 1137×340 | 8/8 | 352×124 / 352×124 / 1137×366 | 34/34 |
| TextInput flat | x34 y498.5 356×124 | 356×124 / 330×98 / 1137×340 | 8/8 | 356×124 / 356×124 / 1137×366 | 34/34 |
| Bare div | x16 y684 320×180 | 320×180 / 294×154 / 775×484 | 8/8 | 320×180 / 320×180 / 775×510 | 34/34 |

- **TextInput auto-height fix verified**: default and flat TextInput are **124px tall in both
  modes** (was 124 css vs 150 drawn before the pin). All target and wrapper rects match between
  modes at x/y/width/height (wrapper: ScrollView 16,81.5 320×180; default 16,305 360×132; flat
  32,496.5 360×128; bare 16,684 320×180), so page sections no longer shift.
- Drawn overlay geometry (unchanged): overlay box = target box; bars 26px wide flush right /
  26px tall flush bottom; corner 26×26; drawn tracks/thumbs:
  - ScrollView: v track 26×94 thumb 26×32 at (306,111.5); h track 234×26 thumb 95×26 at (46,231.5); corner (306,231.5)
  - TextInput default: v track 26×46 thumb 26×26 at (346,335); h track 274×26 thumb 85×26 at (46,407); corner (346,407)
  - TextInput flat: v track 26×46 thumb 26×26 at (364,524.5); h track 278×26 thumb 87×26 at (60,596.5); corner (364,596.5)
  - Bare: v track 26×102 thumb 26×36 at (310,710); h track 242×26 thumb 100×26 at (42,838); corner (310,838)

## Real visual comparison: css vs drawn

Overall very close: css screenshots show the full Win95 bars (arrow wedges, raised 2px bevels,
dotted 4px track, 26px thumb, 26×26 corner, flat variant outline) in all 3 themes. Pixel diff
(pixelmatch threshold 0.05, includeAA) between css and drawn full-page screenshots:
**original 2111 px (0.21%), candy 2093 px (0.21%), windows1 1102 px (0.11%)**; bbox
original x20..389 y86..863, candy x20..389 y86..863, windows1 x20..389 y86..861 — all inside
the four probe targets (no heading/background diff).

Remaining concrete differences (measured from screenshots/pixels):

1. **Thumb lengths are shorter in native CSS bars** (native thumb uses the gutter-reduced
   client size, drawn uses client + reserved padding). Measured pixel heights/widths css → drawn:
   - ScrollView: vertical **29 → 32px**, horizontal **87 → 95px**
   - TextInput default: vertical 26 → 26px, horizontal **79 → 85px**
   - TextInput flat: vertical 26 → 26px, horizontal **81 → 87px**
   - Bare: vertical **32 → 36px**, horizontal **92 → 100px**
2. **Arrow wedge rasterization differs by ~1px on some buttons.** E.g. original ScrollView
   vertical-start wedge: css 45 material-text px, bbox `(2,9..13,14)` vs drawn 53 px, bbox
   `(2,8..14,14)` (drawn 1px taller/wider); horizontal-start css 44 px `(9,2..14,13)` vs drawn
   42 px same bbox; vertical-end css 49 `(1,1..13,7)` vs drawn 49 `(2,1..14,7)` (1px shift).
   Same pattern on TextInput probes; horizontal-end is identical (56 px) on ScrollView/default.
   Track, bevels and corner are otherwise pixel-identical.
3. **Native bars inside `.inset-surface` sit under the wrapper's `:before` border + inset
   box-shadow; drawn overlay (`z-10`) sits above it.** ScrollView and default TextInput top rows
   of the vertical bar ramp darker in css: rows 309–313 RGB `185,194,236,247,197` vs drawn
   `223,223,254,254,198`; bottom row 197 vs 198. Bare (no inset-surface) and flat top edge match
   exactly. This is the ~5px inset shadow (`inset 2px 2px 3px #0003`) overlaying the native bar.
4. **Flat variant: native CSS also outlines the scrollbar's outer right/bottom edge.** In css
   the 2px `--t-flat-dark` outline (original `rgb(158,158,158)`) runs along the outer right
   edge of the vertical bar and outer bottom edge of the horizontal bar across track and corner
   (e.g. vertical track row 560 ends in 2 `flatDark` px vs drawn `flatLight` checker; horizontal
   track col 200 ends in 2 `flatDark` rows vs drawn `canvas`; flat corner has 100 `flatDark` px
   in css vs 0 in drawn — drawn outlines only thumb/button). Non-flat bars have no equivalent.
5. **Flat corner bevel/background matches** (material, `rgb(198,198,198)` original) except for
   the 2px `flat-dark` outer outline in point 4; non-flat corner is pixel-identical.

No other visible difference: bar widths 26px, alignment/insets, corner size/position, track
checker (4px, offset 2px), thumb/button bevels, flat thumb/button outline, and ScrollView/bare
geometry all match within the items above. No page errors; **156/156 assertions PASS**, exit 0.

## Not covered / caveats

- Chromium only; no Firefox, no WebKit, no touch/coarse pointer (where mode is `native`).
- Headless Chromium on macOS required dropping Playwright's `--hide-scrollbars`; a headed or
  classic-scrollbar OS may differ in native scrollbar chrome, but the css geometry/pixels above
  are real Chromium painting.
- No interaction tests (dragging thumbs, arrow clicks, wheel) — this probe is appearance and
  geometry only.
