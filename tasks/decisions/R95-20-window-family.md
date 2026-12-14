# R95-20 Window family — decision record

Date 2026-12-13. Task R95-20. The yardstick is the R95-8 harness, now at 39 cases (14 Frame,
18 Button, 7 Window) over 59 themes, of which 4 are captured as pixels. This record says what
was ported and the contract it keeps, how the reference's styles were rebuilt, the two bugs
the new stage found, which differences are deliberate, what changed in the harness, what the
run measures, and what stays open.

Commits, in order:

| Commit | Subject |
| --- | --- |
| `5d80692` | feat(window): port the Window family to Tailwind |
| `e800c4e` | docs(window): show the Window story with the fork's own components |
| `7fb39c9` | test(window): port the Window family specs |
| `056c170` | test(api): claim the Window family in the surface manifest |
| `ec0b085` | fix(window): paint the title bar when headerBackground is a gradient |
| `5ee7c7a` | fix(button): keep the reference's font weight inside a bold ancestor |
| `3be2d1a` | test(visual): compare the Window family in a third stage |

## 1. What was ported and the contract kept

`Window`, `WindowHeader` and `WindowContent` are rewritten as Tailwind source, exported from
`src/Window/index.ts` and re-exported from the package root. The public surface is the
reference's, not a redesign:

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `Window` | `children`, `resizable`, `resizeRef`, `shadow`, plus `HTMLAttributes<HTMLDivElement>` and `CommonStyledProps` | forwarded to the root element | `Window` |
| `WindowHeader` | `children`, `active` (default `true`), plus the div attributes and `CommonStyledProps` | forwarded | `WindowHeader` |
| `WindowContent` | `children`, plus the div attributes and `CommonStyledProps` | forwarded | `WindowContent` |

- **The grip stays passive.** `resizable` renders one `<span data-testid="resizeHandle">` and
  hands it `resizeRef`; it paints the diagonal and carries `cursor: nwse-resize`. It has no
  pointer, keyboard or state handling, and the port adds no drag or resize props. Opt-in hooks
  are R95-30's subpath, not this API.
- **`as`** is implemented on all three, as everywhere else in the fork: the rendered element
  replaces `div` and keeps the classes.
- **`className` is merged last** through `cn`, so a consumer class wins over the component's
  own. `Window` merges `shadow && 'frame-shadow'` between the base and `className`, which keeps
  the consumer last.
- **`shadow` is consumed, never forwarded.** `Window.spec.tsx` asserts it adds and drops
  `frame-shadow` and never reaches the DOM as an attribute.

The three inherited suites asserted styled-components output through `renderWithTheme` and
jest-styled-components; `7fb39c9` replaced them with tests of the contract above, plus the
header's active/inactive tokens, a `Button` child under the `.window-header` scope, `as`, and
the react-draggable wrapper that owns the ref. The three paths moved from `pendingSuites` to
`portedSuites`.

The story (`e800c4e`) was a react95/styled-components/`@storybook/react` import set the fork
cannot resolve. Its decorator CSS became inline styles on the `--t-*` variables, the close icon
became two absolutely positioned bars, and the menu strip became a `Frame variant='button'`
until R95-12 ports `Toolbar`. Story title, copy, both windows, the inactive header and the
`resizable` window are unchanged.

## 2. Implementation map

| Part | What it paints | Where |
| --- | --- | --- |
| `Window` | `relative p-[4px] text-[1rem]`, then `createBorderStyles({ style: 'window' })` = `border-w95 border-window` (the same 2px solid bevel `Frame` draws), then `createBoxStyles()` = the border-box box with `material`/`materialText` | `Window.tsx` |
| `Window` shadow | `.frame-shadow`, the class R95-10 introduced for Frame | `components.css` |
| `WindowHeader` geometry | content-box `33px` height with `33px` line-height and a 2px solid `material` border, so the header is 37px tall; `pl-[0.25rem] pr-[3px]`; bold | `WindowHeader.tsx` |
| `WindowHeader` paint | active `bg-header-background bg-[image:var(--t-header-background)] text-header-text`; inactive the `header-not-active-*` trio | `WindowHeader.tsx` |
| Button inside a header | `.window-header .button-layer` — `height: 27px`, `width: 31px`, `min-height: 0`, no horizontal padding, unlayered | `components.css` |
| `WindowContent` | `box-content p-[16px]` | `WindowContent.tsx` |
| The grip | `.window-resize-handle` — 25x25, absolute 10px from the bottom right, six-stop 135° gradient at `8.49px`, `clip-path` triangle, `cursor: nwse-resize` | `components.css` |

## 3. The two bugs the harness found

Neither is a Window bug; both were found by the new stage and fixed where they live.

| Symptom | Cause | Fix | Commit |
| --- | --- | --- | --- |
| The title bar was unpainted on 32 of the 59 themes — a 6.7–7.8% pixel difference on five cases | `theme.headerBackground` is a `linear-gradient(...)` in 32 themes and a flat colour in the rest; the reference paints it with the `background` shorthand, and `bg-header-background` is a `background-color` utility, where a gradient is invalid at computed-value time | the header carries both the colour utility and `bg-[image:var(--t-header-background)]` (and the not-active pair) | `ec0b085` |
| A header Button was bold — every Window case's `window-header-button`, on all 59 themes, plus 40px of bold `X` | a reference Button declares no `font-weight`, so the UA stylesheet's `font: 400 …` stands; Tailwind's preflight sets `font: inherit`, so the fork inherited the header's 700 | `font-normal` added to Button's base classes | `5ee7c7a` |

The Button fix is in `Button.tsx`, which R95-10 owns. The rationale for touching it here: the
difference only appears under a bold ancestor, the 18 Button cases compute 400 before and after
because their parents are normal weight, and a consumer's `font-bold` still wins through `cn`.
No existing case changed, so R95-10's record stays accurate as written.

## 4. Deliberate differences

| Item | Fork | 4.0.0 | Why |
| --- | --- | --- | --- |
| Header button rule | `.window-header .button-layer`, unlayered | the styled Button's own nested rule | Button's geometry is utilities, and utilities live in the `utilities` layer: a rule in `@layer components` loses to `px-[10px]`, `h-[36px]` and `min-h-[36px]` however specific it is. Unlayered is what lets one rule win. `.window-header` exists only as its scope and paints nothing; `.button-layer` is Button's identity class, so an `as`-rendered Button matches too. |
| Header paint | the token feeds both `bg-header-background` and `bg-[image:var(--t-header-background)]` | `background: ${theme.headerBackground}` | The reference uses the shorthand, which accepts a colour or a gradient. One utility cannot: a colour token paints the first and leaves `background-image: none`, a gradient token paints the second and leaves `background-color: transparent` — precisely the pair the shorthand produces for the form the token is not. |
| The grip | `.window-resize-handle` component class | a styled span with the same gradient | The six-stop gradient, its `8.49px` size and the clip triangle are not worth an arbitrary utility twice the length of the rest of the component. |
| `Window` shadow | `.frame-shadow` | the `box-shadow` helper on the element | Identical paint, and reusing R95-10's class avoids a second copy of the same four-layer shadow. |
| `* { box-sizing: border-box }` | inside `@layer base` in `src/global.css` | no `box-sizing` declaration of its own, so everything is content-box | The header's 33px and the content's 16px padding are content-box in the reference. Unlayered, the fork's rule beat every component and utility class, so `box-content` could never win; in `base` it can, while consumer utilities and unlayered consumer CSS still beat both. Behaviour-preserving: preflight already sets the same declaration in the same layer, so every element's computed `box-sizing` is unchanged and only the layering moves. |

## 5. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Per-case owner | a case may carry `owner` in `cases.mjs`; the seven window cases carry `R95-20`, everything else falls back to `DEFAULT_OWNER = 'R95-6'`, and `--record` stamps the owner it used into each entry | ownership is now attached to the case the difference belongs to, so a recording run cannot silently hand a Window difference to the theme task. The tolerance each entry grants is unchanged. |
| `--record` at parity | the old guard refused a run in which nothing differed, because agreement everywhere was the signature of one bundle on both sides. It now asserts the cause (`assertDistinctBundles`): the reference document must carry at least one styled-components `style[data-styled]` tag and the fork document none | the guard is read from where the isolation actually lives, and it holds at parity, which is the state the tree is in. A fixture rendering one bundle on both sides either loses the tags on the reference or gains them on the fork, so it still fails instead of recording "no differences". |
| Zero-width bevel normalisation | when all four `bevel.border*Width` values are `0px`, the four styles normalise to `none` and the four colours to `rgba(0, 0, 0, 0)` | the widths stay compared, so a border that starts painting still fails on width, style and colour; the rule only runs when nothing is painted. It exists because preflight sets `border: 0 solid` on pseudo-elements while the reference's reset lists elements only, so an unbevelled subject reads `solid` on one side and `none` on the other — two resets, not two components. `D4` in the self-test proves a painted border still differs, and the report legend states what the rule could hide. |

`test/visual/baselines/exceptions.json` is still empty (`cases: {}`): the Window stage landed at
parity, and the guard above is what made recording that state possible. The run
`test/visual/baselines/reference/<theme>/window.png` added four images (4 pixel themes), so the
committed set is 12 stage images.

## 6. Verification

Run on this tree, in order; every command exited 0.

| Command | What it printed |
| --- | --- |
| `npm test` | 7 files, 68 tests passed |
| `npm run check:migration` | `Progress: 3/28 families migrated`; `Stories (reported separately): 28 files, 25 mention styled-components`; `Specs (reported separately): 39 files, 0`; `Compiler scope: in sync (27 src files covered)`; `Leakage check PASSED` |
| `npm run build` | `dist/index.mjs` 162.39 kB (gzip 27.16), `dist/index.cjs` 94.48 kB (gzip 21.00), `dist/index.css` 104.39 kB (gzip 28.00); 26 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 10 values, 17 types`, `Pending: 94 names (47 values, 47 types)`, self-test PASS |
| `npm run check:package` | PASS |
| `npm run check:consumer` | PASS, including the Window/Header/Content SSR render |
| `npm run lint` | clean |
| `npm run typescript` | clean, no output; the program is the 27 `src` files `check:migration` reports as covered |
| `npm run check:visual` | `VISUAL: 39 cases, 3 stages, 59 themes (4 with pixels)`; 0 differing computed keys across 0 cases, 0 DOM paths, 0 a11y snapshots; `pixel-diff cases: 0 of 39`; `VISUAL: PASS` |
| `npm run check:visual:self-test` | `SELF-TEST: 16 PASS, 0 FAIL` |

The port moved the family out of the pending list: 34 implementation `.ts`/`.tsx` files still
import `styled-components` (37 before), and one determinism session now compares 156 cell images
(39 cases x 4 pixel themes) instead of 128.

## 7. Open and follow-ups

- **R95-30** owns the opt-in drag and resize hooks. The grip is paint and cursor only until
  then; nothing here decides their API.
- **R95-12** owns `Toolbar`. The story stands in for it with a `Frame variant='button'`, so that
  strip is a placeholder, not a port of the reference's toolbar.
- **`Button.stories.tsx`** still mentions styled-components. That is R95-10's story, not this
  task's, and it is why the migration check reports 25 story files instead of 24.
