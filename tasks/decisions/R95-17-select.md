# R95-17 Select and SelectNative — decision record

Date 2026-12-13. Task R95-17. The yardstick is the R95-8 harness, now at 87 cases (14 Frame,
18 Button, 7 Window, 13 Form, 15 Switch, 11 Menu, 9 Select) over 59 themes, of which 4 are captured
as pixels. This record says what was ported and the contract it keeps, which interaction layer it
adopts and what that costs in placement, the keyboard and typeahead model it keeps unchanged, how
the reference's styles were re-spelled, the six differences it recorded as known ones, what changed
in the harness, what the run measures, and what stays open.

Commits, in order:

| Commit | Subject |
| --- | --- |
| `4cb81ab` | build(select): pin the @ui-sdk/core positioning engine |
| `7da83ef` | feat(select): port Select and SelectNative to Tailwind with a manual popover |
| `6553719` | test(select): port the Select and SelectNative specs |
| `f0836e6` | fix(select): paint the trigger and the native select like the reference |
| `b495ac9` | test(visual): compare the select family in a seventh stage |
| `d25548f` | test(api): claim the select family in the surface manifest |
| `00f84e6` | docs(select): show Select and SelectNative with the fork's own components |
| `d81812f` | test(select): prove the popover placement and touch path in a browser |

## 1. What was ported and the contract kept

`Select` and `SelectNative` are rewritten as Tailwind source in `src/Select/`, exported from the new
`src/Select/index.ts` and re-exported from the package root. The public surface is the reference's,
including its generic: `Select` stays generic in the option value, so `SelectOption<T>`,
`SelectChangeEvent<T>` and `SelectRef` keep the shape they had, and both components are named
exports with their `*Props` types.

| Component | Props | Ref | `displayName` |
| --- | --- | --- | --- |
| `Select<T>` | `options`, `defaultValue` / `value` / `onChange`, `formatDisplay`, `inputProps`, `labelId` (deprecated), `menuMaxHeight`, `open` / `onOpen` / `onClose`, `disabled` (default `false`), `readOnly`, `shadow` (default `true`), `variant` (default `'default'`), `width` (default `'auto'`), `name`, `aria-label` / `aria-labelledby`, `className`, `style`, `onBlur` / `onFocus` / `onKeyDown` / `onMouseDown`, plus `HTMLAttributes<HTMLDivElement>` (minus the props it owns) and `CommonStyledProps` | the imperative `SelectRef` | `Select` |
| `SelectNative` | `options`, `defaultValue` / `value` / `onChange`, `disabled`, `readOnly`, `shadow`, `variant`, `width`, `name`, `aria-label` / `aria-labelledby`, `className`, `style`, plus `SelectHTMLAttributes<HTMLSelectElement>` (minus the props it owns) | the native `HTMLSelectElement` | `SelectNative` |

- **The generic survives the port.** `SelectOption<T>` is `{ label?: string; value: T }`,
  `SelectChangeEvent<T>` is a change-or-mouse event whose `target` carries `value: T` and
  `name: string | undefined`, and `SelectRef` is `Pick<HTMLInputElement, 'value' | 'focus'> & { node:
  HTMLInputElement | null }`. No `@ui-sdk/*` type appears in any of them (section 2).
- **`options` may hold `null` entries**, as in the reference: `useSelectCommon` filters the truthy
  ones once, and every later decision — the default value, the index arithmetic, the typeahead — uses
  the filtered list. An empty or all-null list yields no options, which the suite renders.
- **Value is controlled or uncontrolled in both places.** `useSelectCommon` resolves `value` /
  `defaultValue` through `useControlledOrUncontrolled`, with `defaultValue` falling back to the first
  option, and `readOnly` short-cutting the setter. `Select` owns the open state the same way
  (`open` / `onOpen`), and `readOnly` disables it with the value.
- **`disabled` and `readOnly` are separate states with the same effect on interaction**
  (`isEnabled = !(disabled || readOnly)`): neither opens, neither types, the trigger loses its
  `tabIndex` only when `disabled` (`isEnabled ? 0 : undefined`). The reference does the same, which
  is why `readOnly` still renders `aria-disabled="false"` — section 8.
- **`formatDisplay` is the display transform only.** `displayLabel` is `formatDisplay(selectedOption)`
  when it is a function and `selectedOption.label` otherwise; nothing else reads it, and the hidden
  input keeps the raw value.
- **`labelId` is kept and deprecated.** It is the fallback for `aria-labelledby`
  (`ariaLabelledBy ?? labelId`), so a consumer migrating from `labelId` keeps its label.
- **`menuMaxHeight` is an inline override, not the height cap.** It sets `overflow: auto` and
  `maxHeight` on the list; the engine's `--available-height` cap stays in the class (section 2).
- **The hidden input carries the form value.** `Select` renders
  `<input type="hidden" name={name} value={String(value)} {...inputProps} />`, so whatever the
  generic `T` is, a form submits its string form; `inputProps` spreads last and can override either
  field. The suite reads the value out of `FormData` after a submit, and the probe reads it from a
  real form (section 7).
- **The ref is the reference's hijack, unchanged.** `useImperativeHandle` returns
  `{ focus, node: inputRef.current, value: String(value) }`, so `ref.current.focus()` focuses the
  trigger (not the hidden input), `node` is the hidden input and `value` is the same string the form
  submits.
- **`SelectNative` is an explicit public export, not a switch.** It renders the same wrapper and the
  same `Button` decoration around a real `<select>`, whose options are `label ?? value` and whose
  `value` is the controlled string. Its `onChange(selectedOption, { fromEvent })` looks the option up
  by `event.target.value`, so a consumer gets the option object rather than the DOM event, and the
  native select's own `name`/`value` carry form participation. `disabled` and `readOnly` install
  `noOp`.
- **`SelectNative` forwards `shadow` to the DOM**, exactly as the reference does (React logs a
  dev-only non-boolean-attribute warning for it); the wrapper it renders never receives it, which is
  why a native select has no inset shadow.
- **Both are root-exported with their types.** `src/index.ts` exports `./Select`, whose barrel
  re-exports `./Select` and `./SelectNative`; `check:api` moved `Select`, `SelectNative`,
  `SelectProps` and `SelectNativeProps` from pending to supported in `d25548f`.

The inherited suites asserted styled-components output through `renderWithTheme` and
jest-styled-components; `6553719` replaced them with plain `render` and tests of the contract above.
`Select` now runs 83 tests and `SelectNative` 14; both moved from `pendingSuites` to `portedSuites`.
Two jsdom gaps are bridged inside the suite rather than in the component: the positioning engine is
mocked (`vi.mock('@ui-sdk/core')`, so the spec asserts the call and its cleanup, not geometry), and
the popover methods are polyfilled for the duration of the file, because jsdom 31 applies
`[popover]:not(:popover-open) { display: none }` and ships no popover API, so the list would be out
of the accessibility tree and no option could take the focus the keyboard model is built on.

The story (`00f84e6`) imported the published package, styled-components and `@storybook/react`, none
of which the fork resolves: it now imports `GroupBox`, the `Window` family and `./Select` from `src`,
the decorator's wrapper and its `#default-selects`/`#cutout` rules are inline style props over the
`--t-*` variables, and the `ScrollView` cut-out is a plain `div`. Titles, story names and copy are
unchanged.

## 2. The interaction layer, per R95-7

R95-7 recommended `@ui-sdk/core`'s `position` for tethering, edge collision and browser fallbacks,
manual popover mode for the layer and dismissal, and keeping `useSelectState` rather than adopting
SDK Select. This task is the first consumer and does exactly that.

- **`@ui-sdk/core@0.1.0-beta.25` is pinned exact in `dependencies`** (`4cb81ab`), because R95-7
  requires the beta to be re-checked on every upgrade. `vite.config.ts` is untouched: the repo
  bundles its dependencies, so the engine is inside `dist/index.mjs` and there is no externalisation.
- **The whole vendor surface is `src/common/position.ts`**: `position(anchor, element, options):
  PositionCleanup`, `showPopover(element)`, `hidePopover(element)`, and our own `PositionSide`,
  `PositionAlign`, `PositionOptions` and `PositionCleanup`. No `@ui-sdk/*` type reaches `src`'s
  public surface or the declarations, and replacing the engine later is that one file.
- **The engine's own JavaScript fallback is delegated, not re-implemented.** `position` is called
  through unchanged and its returned cleanup is wrapped in `() => void`, so whatever it started
  (rAF loop, slow re-check, move listeners, shadow-root watchers) stops when it is called. R95-7
  measured the fallback to be geometry- and pixel-identical to the anchor path; this task adds no
  `@supports` branch of its own.
- **The dropdown is a `popover="manual"` `ul`, rendered only while open.** It is not a portal: it
  stays in the wrapper and enters the top layer through the popover API. `showPopover`/`hidePopover`
  return early where the API is missing (jsdom), so rendering cannot throw there; the suite
  polyfills the two methods for its own cases (section 1).
- **Show, focus and place all happen in the list's ref callback**, in that order: `showPopover`
  first, because a popover that is not showing is `display: none` and the option focus that follows
  reads the list's height; then `handleSetDropdownRef`, which focuses the buffered active option;
  then `position(wrapper, list, { side: 'bottom', align: 'start', sideOffset: 2 })`. A null ref
  hides the popover while the element is still in the document, and the unmount path is defensive.
  The wrapper — not the trigger — is the anchor, because the reference positioned the list inside
  the wrapper's box.
- **Geometry comes from the engine's variables.** The list is `w-[calc(var(--anchor-width)_-_2px)]`
  in the default variant and `w-[var(--anchor-width)]` flat, so it follows the wrapper's width
  including `width` props; `max-h-[var(--available-height)] overflow-y-auto` caps it to the space
  the engine measured, so it only scrolls when it could not fit; `menuMaxHeight` is still an inline
  `maxHeight`/`overflow` override on top. The engine writes `data-side`, `data-align`,
  `--available-width`, `--available-height` and `--anchor-width` inline, and flips and clamps by
  itself — the probe saw `data-side="top"` with a 538px available height at the bottom edge.
- **Cleanup is explicit.** `positionCleanup.current?.()` runs on every ref change (close), the
  previous element is hidden, and the engine is started again on reopen. `Select.spec.tsx` asserts
  one cleanup per close and one more on unmount.
- **Dismissal is explicit only**: Escape, an outside `mousedown` (with `preventDefault`, so focus
  does not move to the press target), an option's click, and Tab. There is no light dismiss, no
  focus trap and no `inert`, so the page stays usable while the menu is open.
- **Focus returns to the trigger on select, on Escape and on Tab**; `Shift+Tab` selects and lets the
  browser move backwards instead. An outside `mousedown` deliberately does not restore it — the
  focused option unmounts and focus falls to the body, which is what the probe observed.
- **Touch needs no switch.** The custom control works on touch through the browser's synthesized
  mouse events, so there is no automatic implementation switch; `SelectNative` stays an explicit
  public export for consumers who want the platform control. The probe proves the tap path
  (section 7) and the suite drives the same sequence in jsdom.
- **The focus paint follows the fork's `:focus-visible` convention (R95-10), not the reference's
  `:focus`.** The reference's `${StyledInner}:focus &` became `group/inner` on the trigger plus
  `group-focus-visible/inner:*` on the content, which paints `bg-hover-background`,
  `text-canvas-text-invert` and a 2px dotted `border-focus-secondary` — what the harness asserts on
  both sides. A mouse click therefore no longer paints the ring, which is the fork's documented
  difference.

**The 2px placement difference from the reference's old geometry.** `4.0.0` positioned the list
absolutely inside the wrapper's *padding box* with `translateY(100%)`; this port places it against
the wrapper's *border box*. The brief's numbers (`sideOffset: 2`, default width `--anchor-width - 2`,
flat `--anchor-width`) were followed exactly, so an open menu sits differently by a constant:

| | reference 4.0.0 | this port |
| --- | --- | --- |
| top edge | `wrapper.bottom` (`bottom: -2px` + `translateY(100%)`) | `wrapper.bottom + 2` (`sideOffset`) |
| left edge | `wrapper.left + 2` (`left: 0` in the padding box) | `wrapper.left` |
| width, default | `wrapper.width - 6` (`calc(100% - 2px)` of the padding box) | `wrapper.width - 2` |
| width, flat | `wrapper.width - 4` | `wrapper.width` |

So an open menu is 2px lower, 2px further left and 2px wider on each side than the reference's.
Changing it is one line (`sideOffset: 0` and `calc(var(--anchor-width) - 6px)` / `- 4px`); the
decision is recorded in section 8 rather than taken silently.

## 3. Keyboard and typeahead

The shipped `useSelectState` model is kept unchanged: the port reuses the hook and touches it only
to give two `useRef` calls initialisers React 19's types demand
(`useRef<number | undefined>(undefined)` and `useRef<ReturnType<typeof setTimeout> | undefined>`), a
type-only change with no effect on behaviour. No keyboard or typeahead logic was rewritten, and
`useSelectState` is still not exported. What the model does:

- **Opening keys.** `ArrowDown`, `ArrowUp`, `Home` and `End` open the list on the selected option
  when it is closed (`preventDefault` first); while open they move to the next, previous, first and
  last option. Movement clamps rather than wraps.
- **`Enter` selects the active option and closes** — only while open. `Space` opens when closed and
  selects-and-closes when open, so space is never a typeahead character.
- **`Escape` closes and returns focus to the trigger**, and does nothing while closed.
- **`Tab` selects the active option and closes**: without Shift it also prevents the default so
  focus lands back on the trigger; with Shift the browser performs the tab.
- **Any modifier combination other than `Shift+Tab` returns unhandled**, so a consumer's shortcut is
  untouched.
- **Typeahead is the reference's two-mode model, with a 1000 ms accumulator.** A key whose `code`
  matches `^Key` (an ASCII letter, layout-independent — digits, punctuation and Space are not
  characters) is `preventDefault`ed and `stopPropagation`ed, then searched. In `search` mode the
  accumulated string is matched as an upper-cased prefix against `label`, from the beginning of the
  list, and a string that matches nothing falls back to its last letter. A repeated letter switches
  to `cycleFirstLetter`, which keeps that single letter and steps to the next option after the
  current one that starts with it, wrapping at the end. A different letter after a cycle starts a new
  search rather than appending to it. While the list is closed a match **selects**, while it is open
  a match **activates** (moves focus) — the reference's behaviour, unchanged.
- **One inherited assertion does not hold and was rewritten.** The inherited suite asserted that
  `T`, `T`, `E` lands back on `ten`: with the shipped hook the second `T` is a cycle to `twenty`, and
  `E` then starts a fresh search for `TE` → nothing → fallback to `E` → nothing, so focus stays on
  `twenty`. `6553719` replaced it with a case that is true of this model: `T`, `T` cycles to
  `twenty`, then `H` searches `TH` and lands on `thirty`.

## 4. Implementation map

`Select.styles.tsx` now holds class-string helpers instead of styled declarations, and nothing in
`src/Select` needed a rule in `components.css`: every reference declaration had a utility or a
shared helper. Two parent-state rules became Tailwind groups.

| Reference declaration | Fork spelling | Why |
| --- | --- | --- |
| `sharedWrapperStyles`: `height: blockSizes.md`, `display: inline-block`, `font-size: 1rem` | `sharedWrapperClasses` = `inline-block h-[36px] text-[1rem]` | Tailwind only sees static class strings, so `blockSizes.md` is a literal |
| `StyledSelectWrapper = styled(StyledScrollView)` with a `$disabled` background and `:focus` outline reset | `defaultSelectWrapperClasses` = `createInsetSurface({ shadow: Boolean(shadow) })` plus the shared wrapper classes, `bg-material`/`bg-canvas`, `text-disabled`/`text-canvas-text`, `cursor-default`/`cursor-pointer`, `focus:outline-none` | `createInsetSurface` *is* the `StyledScrollView` frame; the rest are token utilities |
| `StyledFlatSelectWrapper` = `createFlatBoxStyles()` plus a `$disabled` `theme.flatLight` | `flatSelectWrapperClasses` = `createFlatBoxStyles()` plus the shared wrapper classes and `disabled && 'bg-flat-light'` | the shared helper takes no disabled flag, so the class supplies it, as `Button` and `TextInput` do |
| `StyledInner`: flex, `align-items: center`, `justify-content: space-between`, `height/width: 100%`, `&:focus { outline: none }` | `innerClasses` = `group/inner box-content flex h-full w-full items-center justify-between focus:outline-none` | the flex line is literals; `group/inner` exists for the content's focus rule below, and `box-content` restores the reference's `content-box` (section 5) |
| `StyledSelectContent` = `sharedInputContentStyles` + `padding-right: 8px` + `height/width: calc(100% - 4px)` + `margin: 0 2px` + a 2px transparent border | `selectContentClasses`: `box-border flex h-[calc(100%_-_4px)] w-[calc(100%_-_4px)] items-center mx-[2px] border-2 border-transparent pl-[4px] pr-[8px] overflow-hidden whitespace-nowrap select-none leading-[100%]` | one utility per declaration; `sharedInputContentStyles` is spelled out because it is used by two components here |
| `${StyledInner}:focus &` → the `hoverBackground`/`canvasTextInvert` pair and a 2px dotted `focusSecondary` border | `group-focus-visible/inner:bg-hover-background`, `…:text-canvas-text-invert`, `…:border-dotted`, `…:border-focus-secondary` | a parent state becomes a group variant, and `:focus-visible` is the fork's convention (R95-10) |
| `StyledDropdownButton = styled(Button).attrs({ 'aria-hidden': true })` with `width: 30px`, `padding: 0`, `flex-shrink: 0`, `height: 100%`, `margin-right: 0` flat, absolute placement native, `pointer-events` | the fork's `Button` rendered `as='div'` with `dropdownButtonClasses`: `group/dropdown w-[30px] p-0 shrink-0 h-full min-h-0`, `variant === 'flat' && 'mr-0'`, `bg-flat-light` when disabled flat, the native absolute placement, `pointer-events-none`/`auto`, plus `aria-hidden`, `data-testid`, `tabIndex={-1}` and `type='button'` | the reference extended `StyledButton`; the fork composes `Button` through `as` and `className` instead of `styled()`. It gets **no `disabled` prop** — the reference passed only the transient `$disabled`, so the flat background comes from the class (section 5) |
| `StyledDropdownIcon`: an absolutely centred zero-size box with 6px transparent side borders and a 6px `materialText` top border; disabled adds `materialTextDisabled` and a `drop-shadow(1px 1px 0 …)`; `${StyledDropdownButton}:active &` adds `margin-top: 2px` | `dropdownIconClasses`: `absolute left-1/2 top-1/2 h-0 w-0 -translate-x-1/2 -translate-y-1/2 border-x-[6px] border-x-transparent border-t-[6px] border-t-material-text`, `group-active/dropdown:mt-[2px]`, and the disabled `border-t-material-text-disabled` with `[filter:drop-shadow(1px_1px_0_var(--t-material-text-disabled-shadow))]` | the triangle is borders, as in the reference; the active state is a group variant and the filter is a property, because no utility expresses it over a token |
| `StyledDropdownMenu`: `box-sizing`, `font-size: 1rem`, `position: absolute`, `transform: translateY(100%)`, `left: 0`, `bottom: -2px`/`2px`, `width: calc(100% - 2px)`/`100%`, `background: canvas`, `padding: 2px`, `border-top: none`, `cursor: default` then `cursor: pointer`, `z-index: 1`, `box-shadow: commonShadow`, a 2px `borderDarkest`/`flatDark` border and `createScrollbars` | `dropdownMenuClasses`: `box-border bg-canvas p-[2px] text-[1rem] cursor-pointer z-[1] [box-shadow:var(--shadow-tooltip)]`, `max-h-[var(--available-height)] overflow-y-auto`, the width and border per variant, `createScrollbars(variant)` | the absolute `translateY(100%)` placement is gone — the popover and `position()` own it (section 2); the second `cursor` declaration is the one that painted, so the list is `cursor-pointer`; `--shadow-tooltip` is `4px 4px 10px 0 rgba(0, 0, 0, 0.35)` in `global.css`, the variable `.frame-shadow` uses, so no empty `shadow-*` layers are composed |
| `StyledDropdownMenuItem`: `box-sizing`, `width: 100%`, `padding-left: 8px`, `height`/`line-height: calc(blockSizes.md - 4px)`, `font-size: 1rem`, nowrap and ellipsis, `color: canvasText`, `&:focus { outline: 0 }`, the active hover pair, `user-select: none` | `dropdownMenuItemClasses`: `box-border w-full pl-[8px] h-[calc(36px_-_4px)] text-[1rem] leading-[calc(36px_-_4px)] text-canvas-text whitespace-nowrap overflow-hidden text-ellipsis select-none focus:outline-none`, `active && 'bg-hover-background text-canvas-text-invert'` | literals; the font-size must precede `leading-*` because `cn`'s tailwind-merge treats a `text-[…]` size as conflicting with a line-height and would drop the line-height |
| `StyledNativeSelect`: `-moz-appearance`/`-webkit-appearance: none`, `display: block`, `width/height: 100%`, `color: inherit`, `font-size: 1rem`, `border: 0`, `margin: 0`, `background: none`, `-webkit-tap-highlight-color: transparent`, `border-radius: 0`, `padding-right: 30px`, `sharedInputContentStyles`, `cursor: pointer`, and a disabled block | `nativeSelectClasses`: `block box-border w-full h-full m-0 border-0 rounded-none bg-transparent pl-[4px] pr-[30px] whitespace-nowrap overflow-hidden text-[1rem] leading-[100%] text-inherit select-none appearance-none cursor-pointer [-webkit-tap-highlight-color:transparent]`, plus `[font-family:revert]`, `disabled && '[opacity:revert]'` and the disabled `text-disabled bg-material cursor-default` | `appearance-none` drops both vendor prefixes; `[font-family:revert]` and `[opacity:revert]` roll preflight's `font: inherit` and `opacity: 1` back to the UA values react95's reset leaves on a `select` (section 5) |
| transient props `$disabled`, `native`, `variant` | plain props, destructured before the spread | transient props existed to keep them out of the DOM; destructuring does that with no naming convention |
| `tabIndex = isEnabled ? 1 : undefined` on the trigger | `tabIndex = isEnabled ? 0 : undefined` | the task removes the positive tab stop, which took focus before every `0` in the document; the trigger stays a tab stop |
| `data-testid` markers for the suite | `select-button` and `select-icon` on the two inner nodes | the suites measure class composition on the nodes the reference's styled components created |

## 5. Deliberate differences

Six of the nine select cases record a difference, all of them DOM only, all of them owned by
`R95-17` with `computed: []`, `a11y: false` and `maxDiffRatio: 0`. The seventh stage therefore
passes with **0 unexpected** differences, and **18** cases are recorded in total (R95-13: 9,
R95-16: 3, R95-17: 6).

| Case | Subject | Recorded paths |
| --- | --- | --- |
| `select-default`, `select-flat`, `select-width`, `select-no-shadow` | the trigger | `root.attrs.tabindex`, `root.children[1].attrs.type` |
| `select-disabled`, `select-disabled-flat` | the trigger | `root.children[1].attrs.type` |

- **`root.attrs.tabindex` is the task's own change.** The reference's trigger was
  `tabIndex={isEnabled ? 1 : undefined}`; a positive tab index takes focus before every `0` on the
  page, so the trigger jumped the queue ahead of the document's own tab order. The task removes it,
  and the fork's trigger is `isEnabled ? 0 : undefined` — still a tab stop, in document order. Four
  cases record it; the two disabled ones record nothing here, because a disabled trigger has no
  `tabindex` on either side.
- **`root.children[1].attrs.type` is a fork-stack artefact, and it paints nothing.** Both libraries
  render the decoration through `Button` with `as='div'`, so `root.children[1]` is that `div` on both
  sides. The fork's `Button` writes its own `type="button"` default as a real attribute on whatever
  element it renders; styled-components drops `type` as an invalid attribute for a `div`, so the
  reference's copy has none. The attribute is invalid-but-harmless on a `div`, changes no computed
  style and no pixel. Silencing it needs a change in `src/Button` (a later task) or a `type={null}`
  hack here, which would be a hack in the port to please a comparison; it is recorded instead.
- **Nothing paints differently, and the other cases are at parity on all four surfaces.** Every
  select entry has `maxDiffRatio: 0`, and none of them contributes a differing computed key, an
  accessibility difference or a single differing pixel on any of the four pixel themes; the run's
  2 of 87 pixel cases and 1 accessibility case are R95-16's. `select-native`, `select-native-flat`
  and `select-native-disabled` record nothing at all.

**Why the open menu is not a visual case.** An open dropdown is a `popover="manual"` element in the
top layer, which escapes the cell's `overflow: hidden`: it is painted outside the 200x120 cell the
harness screenshots, so a per-cell pixel comparison could not see it, and the DOM/computed surfaces
read a closed component. Its paint and placement are covered elsewhere — the probe measures the
list's rect, side, alignment, width and cap in a real browser, and `Select.spec.tsx` pins the class
composition of the list, its items and the active pair.

## 6. Harness changes, and why the gate is no weaker

| Change | What it does | Why it does not weaken the gate |
| --- | --- | --- |
| Seventh stage | `STAGES` is `frame`, `button`, `window`, `form`, `switch`, `menu`, `select`; `casesFor('select')` selects the new cases | `layout.mjs` is untouched, so every committed Frame, Button, Window, Form, Switch and Menu baseline still applies, and each select cell takes a slot in the same 4x5 grid |
| `selectCase` shape | a case carries `component` (`'select'` or `'native'`), `options` (the three shared options), `props`, and a `subject` derived from the component | the four surfaces read the element the case names, and the shape is data, not a second renderer |
| The subject is the trigger or the native `select`, never the wrapper | `subject: 'trigger'` for the custom control, `'select'` for the native one | neither library forwards props to the outer wrapper, so nothing could mark it; both spread the remaining props onto the trigger (`role="button"`) or onto the `select` |
| One tree, two fixtures | `fork/main.jsx` and `reference/main.jsx` both build `<Control {...props} options={options} {...markSubject(...)} />` from that data, with `Control` chosen by `component` | a case cannot describe a different tree to each side; the only per-side difference is which library the components come from |
| Per-case owner | the nine select cases carry `owner: 'R95-17'`; everything else keeps its owner or falls back to `DEFAULT_OWNER = 'R95-6'` | a difference in a select case can no longer be recorded against the task that owned the comparison |
| No focus case | there is none for the select stage | the port's focus paint is a `:focus-visible` state the harness already drives for other stages, and the open menu is outside the cell (section 5); focus behaviour is covered by the suite and the probe |

No normalisation was added or widened. The self-test is still **16** assertions (A1–A6, B1–B4,
C1–C2, D1–D4); its only change is the comment above A3 now reading seven stages. The nine cases:

| Case | Subject | Props |
| --- | --- | --- |
| `select-default` | the trigger | `defaultValue: 'twenty'` |
| `select-flat` | the trigger | `variant: 'flat'` |
| `select-width` | the trigger | `width: '160px'` |
| `select-no-shadow` | the trigger | `shadow: false` |
| `select-disabled` | the trigger | `disabled: true` |
| `select-disabled-flat` | the trigger | `variant: 'flat'`, `disabled: true` |
| `select-native`, `select-native-flat`, `select-native-disabled` | the native `select` | the same three states on `SelectNative` |

The stage added four reference images, `test/visual/baselines/reference/<theme>/select.png`, so the
committed set is **28** stage images (4 pixel themes x 7 stages), and one determinism session now
compares **348** cell images (87 cases x 4 pixel themes) instead of 312. `--record` wrote all 28 and
reported 0.00% for every pre-existing image; the twelve earlier exception entries were restored
byte-for-byte (64 insertions, no deletions).

## 7. Verification

Every command below exited 0.

| Command | What it printed |
| --- | --- |
| `npm run lint` | clean, no output (`oxlint src`) |
| `npm run typescript` | clean, no output |
| `npm test` | 15 files, 287 tests (`Select` 83, `SelectNative` 14; the other 190 unchanged) |
| `npm run build` | `dist/index.mjs` 218.36 kB (gzip 43.73), `dist/index.cjs` 132.01 kB (gzip 34.11), `dist/index.css` 111.97 kB (gzip 29.39); 46 `.d.ts` files under `dist` |
| `npm run check:api` | `Supported: 18 values, 25 types`, `Pending: 78 names (39 values, 39 types)`, self-test PASS |
| `npm run check:package` | PASS, including `Consumer types: OK` |
| `npm run check:consumer` | PASS for `cjs` and `esm`, including `cjs rendered Select and SelectNative` and `esm rendered Select and SelectNative` |
| `npm run check:migration` | `Progress: 9/28 families migrated`; `Stories (reported separately): 28 files, 19 mention styled-components`; `Specs (reported separately): 39 files, 0`; `Compiler scope: in sync (47 src files covered)`; `Leakage check PASSED` |
| `npm run check:themes` | `tokens.css is up to date (60 themes)` |
| `npm run check:theme` | `19 assertions passed` |
| `npm run check:visual` | `VISUAL: 87 cases, 7 stages, 59 themes (4 with pixels), Chromium 160.0.8195.19`; 0 differing computed keys, 23 DOM paths across 15 cases, 1 accessibility case, 2 of 87 pixel cases; `unexpected: 0`; `resolved: 0`; `known differences: 18 cases recorded (R95-13: 9, R95-16: 3, R95-17: 6)`; `VISUAL: PASS` |

The ten cheap rows were run on this tree at `d81812f`, the branch head before this record's commit.
The last row is the `check:visual` run recorded in `b495ac9` (its output is
`/tmp/r95-17/visual-report.md` and `test/visual/.out/report.md`); the gate takes about four minutes
and the final chain runs it and `check:visual:self-test` once, so neither was re-run for this
record. The browser probe behind sections 2, 3 and 5 is a separate, committed run:
`node tasks/decisions/probes/r95-17/run.mjs` printed `20/20 assertions PASS` in Chromium
160.0.8195.19 (see `tasks/decisions/probes/r95-17/RESULTS.md`).

The port moved the family out of the pending list: **27** implementation `.ts`/`.tsx` files still
import `styled-components` (28 before — this port's `Select.styles.tsx` was the one that changed).
`check:migration` decides by substring, so any occurrence of the word counts; the comments this port
wrote spell it out only where the sentence is about the reference.

The measured task diff before this record was **33 files, +2676/−788** (`git diff --stat
37279ab..HEAD`): the two components and their helpers, the position wrapper, the two new barrel
entries, the two suites and the story, the manifest and consumer fixture, the seventh stage with its
four reference images, the probe directory, and the `package.json`/lockfile/`tsconfig`/
`component-status` entries. This record and the two documents it corrects add to that number.

## 8. Open and follow-ups

- **The licence obligation for the bundled engine is R95-29's.** `@ui-sdk/core` is Apache-2.0, ships
  no `NOTICE` file, and is bundled into `dist` (the repo bundles its dependencies), so the published
  artifact carries third-party code and needs whatever notice Apache-2.0 requires for it. This task
  adds the dependency and records the fact; the publishing decision belongs to R95-29. The pin stays
  exact and the beta is re-checked on every upgrade, per R95-7.
- **The open menu is not pixel-compared** (section 5). A top-layer popover escapes the cell, so the
  stage reads a closed component; the probe and the suites are what cover the open state. If a later
  task wants the menu in pixels, it needs a surface that is not clipped to the cell.
- **The 2px placement difference from the reference's old absolute geometry is still open**
  (section 2). The brief's numbers were followed exactly; restoring the reference's edges is
  `sideOffset: 0` and `calc(var(--anchor-width) - 6px)`/`- 4px`. The decision belongs to the brief's
  author or to the R95-8 owner, not to this port.
- **The recorded `type` attribute stays until `src/Button` changes.** `Button` writes its own
  `type="button"` default onto the element it renders; suppressing it for a `div` needs that
  component, a later task, or a `type={null}` hack here. It is DOM only and paints nothing.
- **`readOnly` still renders `aria-disabled="false"`.** The reference feeds only `disabled` into
  `aria-disabled`, so a read-only select announces itself as enabled while refusing to open. Pinned
  as-is rather than fixed silently, because changing it changes the reference's DOM contract; it is
  an accessibility follow-up, and it records nothing today because both sides agree.
- **The story lost the old decorator's `fieldset`/`legend + *` margins.** The styled decorator set
  `fieldset { margin-bottom: 2rem }` and `legend + * { margin-bottom: 1rem }`; the inline-style
  wrapper does not, so the story's spacing is tighter than the published story's. Dev-only: no
  component or consumer is affected.
- **R95-25 depends on this family.** DatePicker's inline window holds a Select; it inherits this
  port's popover, its placement and its recorded differences rather than adding another.
- **R95-26 owns the barrel and the aliases.** `Select` and `SelectNative` and their props types are
  root-exported; the barrel, the legacy aliases that point at this family and any `as` decision stay
  with R95-26.
