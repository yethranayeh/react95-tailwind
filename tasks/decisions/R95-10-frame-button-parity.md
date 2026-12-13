# R95-10 Frame and Button parity — decision record

Date 2026-12-13. Task R95-10. The yardstick is the R95-8 harness: `npm run check:visual`
compares this fork against `react95@4.0.0` in 32 cases (14 Frame, 18 Button) over four
surfaces and 59 themes, and `npm run check:visual:self-test` proves the harness itself. This
record says what was wrong, what closed it, which differences are deliberate, and which one
is still open and owned elsewhere.

## 1. What was wrong

| Symptom | Cause | Fix | Commit |
| --- | --- | --- | --- |
| Frame bevel and Button focus rule painted nothing | the exported `styleReset` was unlayered, so its `div { border: 0 }` and `button { outline: none }` beat every layered rule | the reset's declarations moved into `@layer base`, unchanged | `0f53440` |
| Frame transparent, block, cell-wide, 24px tall | no box styles at all | `position: relative; box-sizing: border-box; display: inline-block; background: material; color: materialText; font-size: 1rem` | `8a55f33` |
| `status`, `inside`, `well` on the sunken bevel | wrong variant map | `button` and `inside` take the button bevel, `status` and `well` take `status`, only `field` is inset | `8a55f33` |
| Button submitted the enclosing form; no touch no-op; `onClick` ran while disabled | form contract | `type="button"` by default and always rendered, `onTouchStart` no-op, `onClick` withheld while disabled | `07a2155` |
| Button 4px wide, 8px padded, `ui-sans-serif`, 24px line-height, pointer cursor when disabled, flat colours swapped, `raised` on the button bevel | box, typography and variant map | 10px padding (square zeroes it), inherited family, `line-height: normal`, `enabled:cursor-pointer`, `raised` on the window bevel, flat on `canvas`/`flatDark`/`flatLight` | `07a2155` |
| bevel, focus ring and primary inset in the wrong place | the bevel was an element border, so it took part in layout | bevel on `::before`, ring on `::after`, primary inset 2px with the darkest outline, as the reference draws them | `49b52c6` |
| Frame's `shadow` prop carried three empty `box-shadow` layers | Tailwind's `shadow-*` utility composes five slots | `.frame-shadow` paints the drop shadow and the bevel's rings only | `0f4a3d5` |
| focus ring on a pressed or disabled button | no state guard | `button-active` / `button-disabled` suppress the ring, as the reference does | `a2e3620` |

The R95-3 note that the built output drops `border-w95` and `border-raised` no longer holds:
`cn` registers the w95 bevel classes in their own tailwind-merge groups (R95-4), and the
browser paints the 2px bevel. Button no longer uses an element bevel at all.

## 2. Deliberate differences

| Item | Fork | 4.0.0 | Why |
| --- | --- | --- | --- |
| `styleReset` | the same declarations, wrapped in `@layer base` | the same declarations, unlayered | The only arrangement that keeps both documented promises: consumer utilities still beat component classes, and the reset no longer cancels them. The reference gets the same effect because styled-components injects after the reset. Unlayered consumer CSS still wins over the reset. |
| Focus ring trigger | `:focus-visible` | `:focus` | The reference shows the ring after a mouse click as well. The port keeps it keyboard-only, which is what the task asks for; the harness focuses both sides and asserts `:focus-visible`, so parity is unaffected. |
| `.bg-flat`, `.bg-flat-disabled` | removed | not present | They were used only by Button and carried `flatLight` and `canvas` the wrong way round. Flat uses the token utilities directly. |
| Frame shadow | `frame-shadow` class | `shadow` prop through the border helper | Identical paint; the utility's empty `box-shadow` slots are a Tailwind artifact the reference has no equivalent of. |
| `button-bevel-*` rules | four classes mirroring `border-raised`, `border-window`, `border-sunken`, `border-window-invert` | the four bevels hardcoded on `::before` | A pseudo-element cannot take a utility class. The duplication is deliberate and the four sets are copied from `borders.css`. |

## 3. Measured result

`npm run check:visual` after each commit: 509 differing computed keys, 18 DOM paths, 32 pixel
cases at the start; 427, 383, 243, 213, 211 after the commits above; 0 DOM paths from `07a2155`
on. Accessibility snapshots were identical on all 32 cases before and after. Pixel maxima fell
with the bevel work (`button-fullwidth` 23.1% -> 22.9%, every other case into 1.3–6.0%).

Every one of the 211 remaining keys is a colour and every one has the same cause (section 4).
Measured with that cause removed, temporarily and without keeping it: 7 keys remain, all
`bevel.boxShadow` on the seven Frame shadow cases, which `0f4a3d5` then closed; **0 of the 32
cases paint differently** and `original` matches the reference on every probed key.

## 4. Open: 29 of the 59 themes (R95-6)

`src/TailwindTheme/generate-themes.mjs` emits the original block as
`:root, [data-theme="original"]`. `:root` ties on specificity with `[data-theme=x]`, and the
generated file is alphabetical, so that block sits after `olive` and overrides the 29 themes
before it: with `data-theme=blue` the fork computes `--t-material: #c6c6c6` and
`--t-border-dark: #848584`, the original palette, although its own block is correct. The 30
themes from `original` to `wmii` are unaffected.

Measured effect: with the selector corrected, temporarily and without keeping it, 7 keys
remained -- all `bevel.boxShadow` on the shadow cases, closed by `0f4a3d5` -- and **0 of the 32
cases painted differently**; every other key in this task's list disappeared.

**The lead decided that R95-6 owns the fix** and that R95-10 must not change theme generation,
because R95-6's redesign (scoped switching, SSR first paint, custom Theme objects) decides which
selector is correct. The three candidates stay listed for R95-6: `:root:not([data-theme]),
[data-theme="original"]`, emitting the original block first, or dropping `:root` altogether. The
32 recorded cases in `test/visual/baselines/exceptions.json` are owned by R95-6, and
`harness/run.mjs` records that owner for any future `--record`.

**Closed by R95-6** (commit `8577da9`; 211 keys -> 0): the selector chosen is
`:root:not([data-theme]), [data-theme="original"]`, and `test/visual/baselines/exceptions.json` is
now empty. See `tasks/decisions/R95-6-theme-repair.md`.

## 5. Verification

`npm run check:visual`, `npm run check:visual:self-test`, `npm test`, `npm run lint`,
`npm run build`, `npm run check:api`, `npm run check:package`, `npm run check:consumer` and
`npm run check:migration`.
