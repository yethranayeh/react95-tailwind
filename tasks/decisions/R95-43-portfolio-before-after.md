# R95-43 portfolio before/after evidence

Date 2026-12-26. Task R95-43 (parent R95-41). Companion to
`tasks/decisions/R95-43-flex-spacing-visually-hidden.md` (§6). This file is the
written before/after proof that the settled `Flex` and `VisuallyHidden` props
cover three real modules of the portfolio at
`/Users/alperhalil/Documents/git/yethranayeh.github.io` without changing the
portfolio. Every "Before" line below is quoted from that repository as it is
today (read-only; nothing there was edited).

Files read:

| Path | Lines |
| --- | --- |
| `src/features/Keyboard/KeyboardProperties.module.scss` | 425 |
| `src/features/Keyboard/KeyboardProperties.tsx` | 70 |
| `src/features/Keyboard/SpeedTab.tsx` | 163 |
| `src/features/Keyboard/HistoryTab.tsx` | 543 |
| `src/features/Keyboard/RacesTab.tsx` | 174 |
| `src/components/windows/WindowBars.module.scss` | 203 |
| `src/components/windows/Toolbar.tsx` | 42 |
| `src/components/windows/AddressBar.tsx` | 82 |
| `src/components/windows/StatusBar.tsx` | 37 |
| `src/components/windows/WindowFooter.tsx` | 18 |
| `src/features/ComputerWindow/ComputerWindow.module.scss` | 242 |
| `src/features/ComputerWindow/ComputerWindow.tsx` | 1138 |

## Rules used in every "After" below

1. Only the settled API is used on `Flex`: `as`, `direction`, `wrap`,
   `justify`, `align`, `alignContent`, `gap`, `grow`, `padding`, `className`,
   `style`, `key`, `children`. `VisuallyHidden` uses `as` and `children`.
   Ordinary HTML/ARIA attributes (`role`, `aria-*`, `type`, `disabled`,
   `onClick`, `inert`, `data-*`, ...) are passed through unchanged, as they are
   today; none is a new prop. Imports move to the package root
   (`import { Flex, VisuallyHidden } from "react95-tailwind"`).
2. **Defaults are not the CSS defaults.** The new `Flex` defaults `align` and
   `alignContent` to `flex-start`, `justify` to `flex-start`
   (decision record §1–2; same defaults as the portfolio's existing
   `src/components/Styled/Flex.module.scss`). The SCSS below mostly leaves
   `align-items` / `align-content` unset, which computes to `stretch`. Every
   After therefore passes `align="stretch"` (and `alignContent="stretch"` on a
   wrapped row) wherever the Before relied on that CSS default. Without it,
   column and row children would shrink to their content width instead of
   stretching.
3. `grow` is `flex: 1 1 0%` + `min-width: 0; min-height: 0` — shorthand
   `flex: 1`. So `grow` replaces `flex: 1` (`.grow` in `StatusBar`), and it is
   **not** used where the Before has `flex: 1 1 auto`, any other flex-basis,
   `flex: none` / `flex: none`-like `0 0 auto`, or an explicit `min-height`
   that `min-height: 0` would override. Those stay in the consumer's `className`
   or `style`, as the decision record §2 lists.
4. `padding` and `gap` emit an inline style. They are used only where the
   Before has no state or context selector overriding the same padding/gap;
   those overrides stay in CSS, because an inline style from the prop would
   beat them.
5. `display: inline-flex`, `display: grid`, `display: table*`, library-owned
   component roots (`Tabs`, `TabBody`, `Button`, `ScrollArea`, `ScrollView`,
   `TableHeadCell`'s inner `div`, `AudioButton`, `Anchor`), responsive
   overrides, `position`, `overflow`, `width`/`height`, `margin`, `flex: none`
   and explicit `flex-basis` stay where they are. Each module ends with a
   "what stays outside and why" list naming every one.

---

## 1. KeyboardProperties

### Sources, size and consumers

- `src/features/Keyboard/KeyboardProperties.module.scss` (425 lines): the
  module.
- `src/features/Keyboard/KeyboardProperties.tsx` (70 lines): window body and
  tab shell; renders `Tabs`, `TabBody`, `WindowFooter`.
- `src/features/Keyboard/SpeedTab.tsx` (163 lines): Speed tab, imports the same
  module (`import styles from "./KeyboardProperties.module.scss";`, line 8).
- `src/features/Keyboard/HistoryTab.tsx` (543 lines): History tab, same import
  (line 23); uses `.historyTab`, `.historyToolbar`, `.rangeLabel`,
  `.rangeButtons`, `.chartFigure`, `.chartTitle`, `.canvasWrap`,
  `.chartCanvas`, `.overlayCanvas`, `.raceInfo`, `.tabScrollArea`,
  `.tabScroll`, `.empty`.
- `src/features/Keyboard/RacesTab.tsx` (174 lines): Races tab, same import
  (line 17); uses `.racesTab`, `.tableArea`, `.tableScroll`, `.racesTable`,
  `.headRow`, `.headCell`, `.raceRow`, `.raceCell`, `.dateCell`,
  `.numericCell`, `.srOnly` and `.empty`.
- `.tabs` and `.tabBody` are passed as `className` to `Tabs` and `TabBody`
  (`KeyboardProperties.tsx` lines 33 and 48); `.profileLink` to `Anchor`
  (line 60); `.tabScrollArea` to the portfolio's `ScrollArea` wrapper
  (`src/components/windows/ScrollArea.tsx`, whose root is a plain `div` with
  `clsx(styles.scrollArea, className)`).

### Before — flex-related SCSS (exact quotes)

`KeyboardProperties.module.scss` lines 4–13:

```scss
.keyboard {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  // The window is content-sized horizontally: ignore the content's intrinsic width so the
  // typing sample and charts never widen the window while they animate or resize.
  contain: inline-size;
}
```

Lines 15–22:

```scss
.content {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 0 var(--space-8) 0;
}
```

Lines 24–27:

```scss
.tabs {
  flex: none;
  margin-top: 8px;
}
```

Lines 29–37:

```scss
.tabBody {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  margin-top: -2px;
  padding: 12px;
}
```

Lines 39–44:

```scss
.tabScrollArea {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
}
```

Lines 46–51:

```scss
.tabScroll {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
}
```

Lines 53–55:

```scss
.profileLink {
  flex: none;
}
```

Lines 57–67 (the shared visually-hidden rule, duplicated in
`WindowSwitcher.module.scss`; decision record §3):

```scss
.srOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

Lines 77–81:

```scss
.speedTab {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
```

Lines 83–87 (not flex: `dl.stats` is a grid and stays CSS):

```scss
.stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
```

Lines 110–114:

```scss
.scaleBlock {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
```

Lines 116–122:

```scss
.scale {
  display: flex;
  align-items: center;
  gap: 6px;
  @include mixins.no-select;
  cursor: default;
}
```

Lines 124–127:

```scss
.scaleWord {
  flex: none;
  font-size: 11px;
}
```

Lines 129–134 (a flex item, not a container; `flex: 1 1 auto` + `min-width: 0`):

```scss
.scaleTrack {
  position: relative;
  flex: 1 1 auto;
  height: 14px;
  min-width: 0;
```

Lines 169–173:

```scss
.sampleRow {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
```

Lines 175–187:

```scss
.sampleText {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 2.6em;
  margin: 0;
  padding: 2px 0;
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  align-items: baseline;
  font-size: 13px;
  line-height: 1.3;
}
```

Lines 191–195 (inline-flex: outside the props by decision record §2):

```scss
.word {
  display: inline-flex;
  flex: none;
  white-space: pre;
}
```

Lines 241–243:

```scss
.replayButton {
  flex: none;
}
```

Lines 254–258:

```scss
.historyTab {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
```

Lines 260–266:

```scss
.historyToolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
```

Lines 268–270 and 272–275:

```scss
.rangeLabel {
  font-size: 11px;
}
```

```scss
.rangeButtons {
  display: flex;
  gap: 4px;
}
```

Lines 277–283:

```scss
.chartFigure {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  min-width: 0;
}
```

Lines 323–329:

```scss
.racesTab {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
```

Lines 331–336 (explicit `264px` basis: outside the props):

```scss
.tableArea {
  display: flex;
  flex: 1 1 264px;
  min-width: 0;
  min-height: 0;
}
```

Lines 338–344:

```scss
.tableScroll {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  contain: size;
}
```

Lines 393–402 (the `div` here is rendered by the library `TableHeadCell`, see
After):

```scss
  > div {
    display: flex;
    align-items: center;
    gap: 3px;
    justify-content: flex-start;
  }

  &.numericCell > div {
    justify-content: flex-end;
  }
```

No other rule in the file is a flex container or declares flex/gap/padding on
a flex container. `.empty` (lines 69–73, `padding: 16px 4px; text-align:
center`) is the empty-state `<p>`, `.stats` is a grid, `.racesTable` a table,
`.letter` `display: inline-block`; none is a flex candidate. `gap` on `.stats`
(line 86) is a grid gap, not flex.

### Before — real JSX usage

`KeyboardProperties.tsx` lines 27–28 and 57:

```tsx
    <div className={styles.keyboard}>
      <div className={styles.content}>
```

```tsx
      <WindowFooter>
```

with `Tabs className={styles.tabs}` (line 33), `TabBody className={styles.tabBody}`
(line 48) and `className={`readable ${styles.profileLink}`}` on `Anchor`
(lines 60–66).

`SpeedTab.tsx` lines 76–78, 101–115, 123–127, 151, 153–155:

```tsx
    <ScrollArea target={scrollRef} className={styles.tabScrollArea}>
      <div ref={scrollRef} className={styles.tabScroll}>
        <div className={styles.speedTab}>
```

```tsx
            <div className={styles.scaleBlock}>
              <div
                className={styles.scale}
                role="img"
                aria-label={t("keyboard.speed.scale", { best: bestText })}
              >
                <span className={styles.scaleWord} aria-hidden="true">
                  {t("keyboard.speed.slow")}
                </span>
                <div className={styles.scaleTrack} aria-hidden="true">
                  <span className={styles.scaleMarker} style={{ left: `${marker}%` }} />
                </div>
                <span className={styles.scaleWord} aria-hidden="true">
                  {t("keyboard.speed.fast")}
                </span>
              </div>
```

```tsx
          <GroupBox label={t("keyboard.speed.seeThisSpeed")} className={styles.sampleGroup}>
            <div className={styles.sampleRow}>
              <p className={styles.sampleText} data-testid="keyboard-speed-sample">
```

```tsx
                <span className={styles.srOnly}>{SAMPLE}</span>
```

```tsx
              <Button size="sm" onClick={replay} className={styles.replayButton}>
                {t("keyboard.speed.replay")}
              </Button>
```

`HistoryTab.tsx` lines 331 and 353 (figure; lines 332–352 are the title,
`.canvasWrap` and the two canvases, none of them flex):

```tsx
    <figure className={styles.chartFigure}>
```

```tsx
    </figure>
```

the histogram figure, lines 480 and 490:

```tsx
    <figure className={styles.chartFigure}>
```

```tsx
    </figure>
```

and the tab shell, lines 507–529:

```tsx
    <ScrollArea target={scrollRef} className={styles.tabScrollArea}>
      <div ref={scrollRef} className={styles.tabScroll}>
        <div className={styles.historyTab}>
          <div className={styles.historyToolbar}>
            <span id="keyboard-range-label" className={styles.rangeLabel}>
              {t("keyboard.history.rangeLabel")}
            </span>
            <div
              className={styles.rangeButtons}
              role="group"
              aria-labelledby="keyboard-range-label"
            >
```

`RacesTab.tsx` lines 109–116:

```tsx
    <div
      className={styles.racesTab}
      style={{ "--race-row-height": `${ROW_HEIGHT}px` } as CSSProperties}
    >
      <ScrollArea target={scrollRef} className={styles.tableArea}>
        <div ref={scrollRef} className={styles.tableScroll} onScroll={handleScroll}>
          <Table className={styles.racesTable}>
            <caption className={styles.srOnly}>
```

and line 131, the children of `TableHeadCell` (the library wraps them in a `div`):

```tsx
                      <span>{label}</span>
```

### After — JSX

`KeyboardProperties.tsx`:

```tsx
import { Flex, Tab, TabBody, Tabs } from "react95-tailwind";
...
  return (
    <Flex direction="column" align="stretch" className={styles.keyboard}>
      <Flex
        direction="column"
        align="stretch"
        padding="0 var(--space-8) 0"
        className={styles.content}
      >
        <Tabs
          value={tab}
          onChange={(value) => setTab(value as KeyboardTab)}
          aria-label={t("keyboard.tabs.label")}
          className={styles.tabs}
        >
          ...
        </Tabs>
        <TabBody
          className={styles.tabBody}
          id={`keyboard-panel-${tab}`}
          aria-labelledby={`keyboard-tab-${tab}`}
        >
          ...
        </TabBody>
      </Flex>
      <WindowFooter>
        <span>{t("keyboard.footer.asOf", { date: syncDate })}</span>
        <Anchor
          className={`readable ${styles.profileLink}`}
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("keyboard.footer.profile")}
        </Anchor>
      </WindowFooter>
    </Flex>
  );
```

`SpeedTab.tsx` (only the flex and sr-only parts change):

```tsx
import { Flex, VisuallyHidden } from "react95-tailwind";
...
    <ScrollArea target={scrollRef} className={styles.tabScrollArea}>
      <div ref={scrollRef} className={styles.tabScroll}>
        <Flex direction="column" align="stretch" gap={14}>
          <dl className={styles.stats}>
            ...
          </dl>

          {bestText !== undefined && (
            <Flex direction="column" align="stretch" gap={4}>
              <Flex
                align="center"
                gap={6}
                role="img"
                aria-label={t("keyboard.speed.scale", { best: bestText })}
                className={styles.scale}
              >
                <span className={styles.scaleWord} aria-hidden="true">
                  {t("keyboard.speed.slow")}
                </span>
                <div className={styles.scaleTrack} aria-hidden="true">
                  <span className={styles.scaleMarker} style={{ left: `${marker}%` }} />
                </div>
                <span className={styles.scaleWord} aria-hidden="true">
                  {t("keyboard.speed.fast")}
                </span>
              </Flex>
              <div className={styles.scaleBest}>
                {t("keyboard.speed.bestValue", { value: bestText })}
              </div>
            </Flex>
          )}

          <GroupBox label={t("keyboard.speed.seeThisSpeed")} className={styles.sampleGroup}>
            <Flex align="flex-start" gap={10}>
              <Flex
                as="p"
                wrap="wrap"
                align="baseline"
                alignContent="flex-start"
                padding="2px 0"
                className={styles.sampleText}
                data-testid="keyboard-speed-sample"
              >
                {SAMPLE_WORDS.map((word, wordIndex) => (
                  <span className={styles.word} key={wordIndex} aria-hidden="true">
                    ...
                  </span>
                ))}
                <VisuallyHidden>{SAMPLE}</VisuallyHidden>
              </Flex>
              <Button size="sm" onClick={replay} className={styles.replayButton}>
                {t("keyboard.speed.replay")}
              </Button>
            </Flex>
            <p className={styles.sampleSource}>{t("keyboard.speed.sampleSource")}</p>
          </GroupBox>
        </Flex>
      </div>
    </ScrollArea>
```

`HistoryTab.tsx` (both charts, lines 331 and 480, become the same figure
element; lines 507–529 become):

```tsx
import { Flex } from "react95-tailwind";
...
    <Flex as="figure" direction="column" align="stretch" gap={4} className={styles.chartFigure}>
      ...
    </Flex>
...
    <ScrollArea target={scrollRef} className={styles.tabScrollArea}>
      <div ref={scrollRef} className={styles.tabScroll}>
        <Flex direction="column" align="stretch" gap={12}>
          <Flex wrap="wrap" align="center" justify="space-between" alignContent="stretch" gap={6}>
            <span id="keyboard-range-label" className={styles.rangeLabel}>
              {t("keyboard.history.rangeLabel")}
            </span>
            <Flex gap={4} align="stretch" role="group" aria-labelledby="keyboard-range-label">
              <AudioButton ...>...</AudioButton>
              <AudioButton ...>...</AudioButton>
            </Flex>
          </Flex>
          <WpmTimeChart key={range} races={visible.races} rolling={visible.rolling} />
          <HistogramChart key={`histogram-${range}`} buckets={buckets} />
        </Flex>
      </div>
    </ScrollArea>
```

`RacesTab.tsx` lines 109–118 and 131:

```tsx
import { Flex, VisuallyHidden } from "react95-tailwind";
...
    <Flex
      direction="column"
      align="stretch"
      className={styles.racesTab}
      style={{ "--race-row-height": `${ROW_HEIGHT}px` } as CSSProperties}
    >
      <ScrollArea target={scrollRef} className={styles.tableArea}>
        <div ref={scrollRef} className={styles.tableScroll} onScroll={handleScroll}>
          <Table className={styles.racesTable}>
            <VisuallyHidden as="caption">
              {t("keyboard.races.caption", { races: formatNumber(language, total) })}
            </VisuallyHidden>
            <TableHead>
              ...
                    <TableHeadCell ...>
                      <span>{label}</span>
                      {active && <span aria-hidden="true">{sort.ascending ? "▲" : "▼"}</span>}
                    </TableHeadCell>
```

### After — CSS that remains in `KeyboardProperties.module.scss`

Only non-flex declarations are left; rules whose every declaration moved into
props are deleted (`.speedTab`, `.scaleBlock`, `.sampleRow`, `.srOnly`,
`.historyTab`, `.historyToolbar`, `.rangeButtons`):

```scss
.keyboard {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  contain: inline-size;
}

.content {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
}

.tabs {
  flex: none;
  margin-top: 8px;
}

.tabBody {            // root element owned by react95-tailwind TabBody
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  margin-top: -2px;
  padding: 12px;
}

.tabScrollArea {      // root element owned by ScrollArea
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
}

.tabScroll {          // plain block flex item with a ref; not a flex container
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
}

.profileLink {
  flex: none;
}

.scale {
  @include mixins.no-select;
  cursor: default;
}

.scaleWord {
  flex: none;
  font-size: 11px;
}

.scaleTrack {
  position: relative;
  flex: 1 1 auto;
  height: 14px;
  min-width: 0;
  overflow: hidden;
  background-color: var(--color-canvas);
  background-image: repeating-linear-gradient(...);
  box-shadow: var(--shadow-in);
  pointer-events: none;
  cursor: default;
}

.sampleText {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 2.6em;
  margin: 0;
  font-size: 13px;
  line-height: 1.3;
}

.word {
  display: inline-flex;
  flex: none;
  white-space: pre;
}

.replayButton {
  flex: none;
}

.chartFigure {
  margin: 0;
  min-width: 0;
}

.racesTab {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
}

.tableArea {          // root element owned by ScrollArea; explicit 264px basis
  display: flex;
  flex: 1 1 264px;
  min-width: 0;
  min-height: 0;
}

.tableScroll {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  contain: size;
}

.headCell {
  ...
  > div {             // div rendered by react95-tailwind TableHeadCell
    display: flex;
    align-items: center;
    gap: 3px;
    justify-content: flex-start;
  }

  &.numericCell > div {
    justify-content: flex-end;
  }
}
```

(`.stats` grid, `.empty`, `.racesTable`, `.headRow`, `.raceRow`, `.raceCell`,
`.dateCell`, `.numericCell`, `.chartCanvas`, `.overlayCanvas`,
`.sampleSource`, `.scaleBest`, `.rangeLabel`, `.raceInfo`, `.tableScroll`'s
siblings are unchanged and omitted here because they never were flex.)

### What stays outside and why — KeyboardProperties

| Leftover | Why it is not a prop |
| --- | --- |
| `.keyboard`, `.content`, `.racesTab` `flex: 1 1 auto` | `flex: 1 1 auto` is deliberately not a prop (record §2); `grow` would change basis to `0%` inside the window column. |
| `.tabScrollArea`, `.tabBody` `display: flex` + `flex-direction` | Roots of `ScrollArea` (portfolio wrapper) and `TabBody` (library); the call site passes only `className`. |
| `.tabBody` `padding: 12px` | Same library-owned root; the `padding` prop only applies to a `Flex` element. |
| `.tableArea` `display: flex; flex: 1 1 264px` | `ScrollArea` root plus an explicit `264px` flex-basis (record §2 names this exact case); a `style={{ flex: "1 1 264px" }}` on a `Flex` would only help once `ScrollArea` renders a `Flex`, which it does not. Kept in the class. |
| `.tableScroll`, `.scaleTrack` `flex: 1 1 auto; min-width: 0` | Flex *items* (`div` with `ref` / track) with `flex: 1 1 auto`, not containers. |
| `.tabs`, `.profileLink`, `.replayButton`, `.scaleWord` `flex: none` | Flex-item items on library/portfolio component roots (`Tabs`, `Anchor`, `Button`) and a word span; `flex: none` is outside the props (record §2). |
| `.word` `display: inline-flex; flex: none; white-space: pre` | The record explicitly leaves `inline-flex` out; `Flex` is a block flex container and would break word layout. |
| `.headCell > div` | The `div` is rendered inside `TableHeadCell` (`src/Table/TableHeadCell.tsx`); replacing it would need a change to that library component, and no new props are allowed on existing components. The `numericCell` modifier stays a CSS selector. |
| `.chartFigure` `margin: 0; min-width: 0`, `.sampleText` `min-height: 2.6em; margin: 0; font-size; line-height`, `.scale` `no-select; cursor` | Margin, sizing, font and non-flex state declarations; `padding`/`gap`/direction/align/wrap/alignContent for these elements moved into the props (`sampleText` also takes `padding="2px 0"`). |
| `.stats` grid `gap: 8px` | `display: grid`; not a flex container. |
| `.srOnly` rule and both uses (`SpeedTab.tsx:151`, `RacesTab.tsx:116`) | Fully replaced by `VisuallyHidden` (`as='caption'` for the table caption, default `span` for the sample text). |

---

## 2. WindowBars

### Sources, size and consumers

- `src/components/windows/WindowBars.module.scss` (203 lines): the module.
  There is no `WindowBars.tsx`; its consumers are:
  - `src/components/windows/Toolbar.tsx` (42 lines): `Toolbar` (`.toolbar`,
    `as` prop `"div" | "nav"`), `ToolbarButton` (`.toolbarButton`),
    `ToolbarDivider` (`.toolbarDivider`, not flex).
  - `src/components/windows/AddressBar.tsx` (82 lines): `AddressBar`
    (`.addressBar`, `.addressLabel`, `.addressField`, `.addressInput`,
    `.addressText`).
  - `src/components/windows/StatusBar.tsx` (37 lines): `StatusBar`
    (`.statusBar`, optional `.multiline`) and `StatusBar.Cell`
    (`.statusCell`, `.grow`, `.fixed`, `.statusText`).
  - `src/components/windows/WindowFooter.tsx` (18 lines): `WindowFooter`
    (`.footer`; already renders the portfolio's old `Flex` inside `Frame`).
- Call sites: `ComputerWindow.tsx` lines 836–878 (`Toolbar`, with `AddressBar`
  inside, line 847), 964–989 (`StatusBar multiline`, cells with `grow`, `role`,
  `aria-live`); `ExperiencesWindow/NavigatorChrome.tsx` lines 212–254
  (`Toolbar`, `ToolbarButton`, `ToolbarDivider`), 256–266 (`AddressBar`
  standalone with `label` and `trailing`), 282–292 (`StatusBar`, cells with
  `grow`, `maxWidth={220}`, `width={36}`); `TerminalWindow/TerminalWindow.tsx`
  lines 769–776 (`StatusBar`, `Cell grow id`); `KeyboardProperties.tsx`
  lines 57–67 (`WindowFooter`).

### Before — flex-related SCSS (exact quotes)

`WindowBars.module.scss` lines 5–15:

```scss
.toolbar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 1px;
  padding: 2px 3px;
  border-bottom: 1px solid var(--color-border-dark);
  font-size: 12px;
  line-height: 1.2;
}
```

Lines 17–29 (state padding follows in lines 48–51, quoted below):

```scss
.toolbarButton {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 2px;
  min-width: 40px;
  padding: 3px 5px 2px;
  border: 0;
  background: transparent;
  color: var(--color-material-text);
  font: inherit;
  cursor: default;
```

Lines 48–51:

```scss
  &:active:not(:disabled) {
    padding: 4px 4px 1px 6px;
    box-shadow: var(--shadow-in);
  }
```

Lines 63–69 (never flex; unchanged):

```scss
.toolbarDivider {
  box-sizing: content-box;
  width: 2px;
  margin: 2px 3px;
  border-left: 1px solid var(--color-border-dark);
  border-right: 1px solid var(--color-border-lightest);
}
```

Lines 73–90:

```scss
.addressBar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding: 2px 3px 3px;
  border-bottom: 1px solid var(--color-border-dark);
  font-size: 12px;
  line-height: 1.2;
}

// Part of the toolbar's row instead of a row of its own.
.toolbar > .addressBar {
  flex: 1;
  padding: 0;
  border: 0;
}
```

Lines 92–95:

```scss
.addressLabel {
  flex: none;
  padding-left: 2px;
}
```

Lines 97–113:

```scss
.addressField {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 4px;
  min-width: 0;
  min-height: 21px;
  padding: 0 4px;
  background: var(--color-canvas);
  box-shadow: var(--shadow-in);
  color: var(--color-canvas-text);

  &:focus-within {
    outline: 1px dotted var(--color-material-text);
    outline-offset: -3px;
  }
}
```

Lines 115–125 (a flex item on `input`, not a container):

```scss
.addressInput {
  flex: 1;
  min-width: 0;
  height: 21px;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: inherit;
  font: inherit;
}
```

Lines 136–147:

```scss
.statusBar {
  box-sizing: content-box;
  display: flex;
  flex: none;
  align-items: stretch;
  gap: 2px;
  min-height: 21px;
  padding: 2px 2px 2px 3px;
  border-top: 1px solid var(--color-border-lightest);
  font-size: 11px;
  line-height: 1.2;
}
```

Lines 149–162:

```scss
.statusCell {
  display: flex;
  align-items: center;
  min-width: 0;
  padding: 0 5px;
  box-shadow: var(--shadow-in);
  color: var(--color-material-text);

  // Stays in the page, so that a live region announces its next text.
  &:has(> .statusText:empty) {
    padding: 0;
    box-shadow: none;
  }
}
```

Lines 164–169 (not flex; unchanged):

```scss
.statusText {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
```

Lines 171–179:

```scss
.grow {
  flex: 1;
}

.fixed {
  flex: none;
  box-sizing: border-box;
  justify-content: center;
}
```

Lines 181–196:

```scss
// Cells stand side by side while each has room for a readable line, and stack on a phone.
.multiline {
  flex-wrap: wrap;

  .grow {
    flex-basis: 200px;
  }

  .statusCell {
    padding: 3px 5px;
  }

  .statusText {
    white-space: normal;
  }
}
```

Lines 200–203 (no flex; unchanged):

```scss
.footer {
  width: 100%;
  padding: var(--space-8) var(--space-12) 0;
}
```

### Before — real JSX usage

`Toolbar.tsx` lines 14–18 and 32–37:

```tsx
    <Element className={styles.toolbar} aria-label={ariaLabel}>
      {children}
    </Element>
```

```tsx
    <button type="button" className={styles.toolbarButton} disabled={disabled} onClick={onClick}>
      <Icon aria-hidden="true" />
      <span>{label}</span>
    </button>
```

`AddressBar.tsx` lines 50–54 and 79:

```tsx
  return (
    <div className={styles.addressBar}>
      {label && <span className={styles.addressLabel}>{label}</span>}
      <div className={styles.addressField}>
```

```tsx
      {trailing}
```

(with `className={styles.addressInput}` on the `input`, line 58, and
`className={styles.addressText}` on the `output`, line 74).

`StatusBar.tsx` lines 7–8 and 24–34:

```tsx
export function StatusBar({ multiline, children }: { multiline?: boolean; children: ReactNode }) {
  return <div className={clsx(styles.statusBar, multiline && styles.multiline)}>{children}</div>;
}
```

```tsx
function Cell({ grow, width, maxWidth, children, ...props }: CellProps) {
  return (
    <span
      className={clsx(styles.statusCell, grow && styles.grow, width !== undefined && styles.fixed)}
      style={{ width, maxWidth }}
      title={typeof children === "string" ? children.trim() || undefined : undefined}
      {...props}
    >
      <span className={styles.statusText}>{children}</span>
    </span>
  );
}
```

`WindowFooter.tsx` lines 11–16 (already `Flex`; `.footer` has no flex declarations):

```tsx
    <Frame variant="well" className={styles.footer}>
      <Flex gap={12} justify="space-between">
        {children}
      </Flex>
    </Frame>
```

### After — JSX

`Toolbar.tsx`:

```tsx
import { Flex } from "react95-tailwind";
...
export function Toolbar({
  as: Element = "div",
  children,
  "aria-label": ariaLabel,
}: {
  as?: "div" | "nav";
  children: ReactNode;
  "aria-label"?: string;
}) {
  return (
    <Flex
      as={Element}
      wrap="wrap"
      align="stretch"
      alignContent="stretch"
      gap={1}
      padding="2px 3px"
      className={styles.toolbar}
      aria-label={ariaLabel}
    >
      {children}
    </Flex>
  );
}

export function ToolbarButton({ icon: Icon, label, disabled, onClick }: ...) {
  return (
    <Flex
      as="button"
      type="button"
      direction="column"
      align="center"
      gap={2}
      className={styles.toolbarButton}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon aria-hidden="true" />
      <span>{label}</span>
    </Flex>
  );
}
```

`AddressBar.tsx`:

```tsx
import { Flex } from "react95-tailwind";
...
  return (
    <Flex align="center" gap={5} className={styles.addressBar}>
      {label && <span className={styles.addressLabel}>{label}</span>}
      <Flex align="center" gap={4} padding="0 4px" className={styles.addressField}>
        {icon && <ImgIcon src={icon} size={16} strictSizing />}
        {onSubmit ? (
          <input
            ref={inputRef}
            className={styles.addressInput}
            ...
          />
        ) : (
          <output className={styles.addressText} aria-label={ariaLabel}>
            {value}
          </output>
        )}
      </Flex>
      {trailing}
    </Flex>
  );
```

`StatusBar.tsx`:

```tsx
import { Flex } from "react95-tailwind";
...
export function StatusBar({ multiline, children }: { multiline?: boolean; children: ReactNode }) {
  return (
    <Flex
      wrap={multiline ? "wrap" : "nowrap"}
      align="stretch"
      alignContent="stretch"
      gap={2}
      padding="2px 2px 2px 3px"
      className={clsx(styles.statusBar, multiline && styles.multiline)}
    >
      {children}
    </Flex>
  );
}

function Cell({ grow, width, maxWidth, children, ...props }: CellProps) {
  return (
    <Flex
      as="span"
      grow={grow}
      justify={width !== undefined ? "center" : undefined}
      align="center"
      className={clsx(styles.statusCell, grow && styles.grow, width !== undefined && styles.fixed)}
      style={{ width, maxWidth }}
      title={typeof children === "string" ? children.trim() || undefined : undefined}
      {...props}
    >
      <span className={styles.statusText}>{children}</span>
    </Flex>
  );
}
```

`WindowFooter.tsx` is unchanged except its import path
(`import { Flex } from "react95-tailwind";` instead of
`import { Flex } from "@/components/Styled";`); the existing
`<Flex gap={12} justify="space-between">` keeps its rendering because the old
portfolio `Flex.module.scss` and the new API have the same defaults.

### After — CSS that remains in `WindowBars.module.scss`

```scss
.toolbar {
  flex: none;
  border-bottom: 1px solid var(--color-border-dark);
  font-size: 12px;
  line-height: 1.2;
}

.toolbarButton {
  min-width: 40px;
  padding: 3px 5px 2px;
  border: 0;
  background: transparent;
  color: var(--color-material-text);
  font: inherit;
  cursor: default;
  svg { ... unchanged ... }
  span { ... unchanged ... }
  &:hover:not(:disabled) { ... unchanged ... }
  &:active:not(:disabled) {
    padding: 4px 4px 1px 6px;
    box-shadow: var(--shadow-in);
  }
  &:disabled { ... unchanged ... }
}

.toolbarDivider { ... unchanged ... }

.addressBar {
  flex: none;
  min-width: 0;
  padding: 2px 3px 3px;
  border-bottom: 1px solid var(--color-border-dark);
  font-size: 12px;
  line-height: 1.2;
}

// Part of the toolbar's row instead of a row of its own.
.toolbar > .addressBar {
  flex: 1;
  padding: 0;
  border: 0;
}

.addressLabel {
  flex: none;
  padding-left: 2px;
}

.addressField {
  flex: 1;
  min-width: 0;
  min-height: 21px;
  background: var(--color-canvas);
  box-shadow: var(--shadow-in);
  color: var(--color-canvas-text);

  &:focus-within {
    outline: 1px dotted var(--color-material-text);
    outline-offset: -3px;
  }
}

.addressInput { ... unchanged ... }
.addressText { ... unchanged ... }

.statusBar {
  box-sizing: content-box;
  flex: none;
  min-height: 21px;
  border-top: 1px solid var(--color-border-lightest);
  font-size: 11px;
  line-height: 1.2;
}

.statusCell {
  min-width: 0;
  padding: 0 5px;
  box-shadow: var(--shadow-in);
  color: var(--color-material-text);

  // Stays in the page, so that a live region announces its next text.
  &:has(> .statusText:empty) {
    padding: 0;
    box-shadow: none;
  }
}

.statusText { ... unchanged ... }

.fixed {
  flex: none;
  box-sizing: border-box;
}

// Cells stand side by side while each has room for a readable line, and stack on a phone.
.multiline {
  .grow {
    flex-basis: 200px;
  }

  .statusCell {
    padding: 3px 5px;
  }

  .statusText {
    white-space: normal;
  }
}

.footer { ... unchanged ... }
```

`.grow { flex: 1; }` and the bare `.multiline { flex-wrap: wrap; }`
declaration are deleted: `grow` and `wrap` now come from the props. The class
names `styles.grow` and `styles.multiline` are still applied by `Cell` /
`StatusBar` because the `.multiline .grow`, `.multiline .statusCell` and
`.multiline .statusText` descendant rules still select on them (CSS Modules
exports every class that appears in any selector).

### What stays outside and why — WindowBars

| Leftover | Why it is not a prop |
| --- | --- |
| `.toolbar`, `.addressBar`, `.statusBar` `flex: none` on their roots | A flex-item property inside the caller's window column; `flex: none` is outside the props (record §2). Roots of `StatusBar`/`Toolbar` are `Flex`, their `className` keeps this. |
| `.toolbar > .addressBar { flex: 1; padding: 0; border: 0; }` | Context selector: the same `AddressBar` is a full-width row in `NavigatorChrome` (`flex: none`) and part of the toolbar row in `ComputerWindow` (`flex: 1`). A `grow` prop is unconditional. The `padding: 0` override also cannot live in a `padding` prop, whose inline style would beat this rule. |
| `.addressBar` `padding: 2px 3px 3px`, `.statusCell` `padding: 0 5px` (+ `.multiline .statusCell` `3px 5px`, `:has(> .statusText:empty)` `padding: 0`), `.toolbarButton` `padding: 3px 5px 2px` (+ `:active` `4px 4px 1px 6px`) | Each base padding is overridden by a state or context rule in CSS; the prop emits an inline style that would win over all of them, so the padding stays with its overrides. |
| `.addressField`, `.addressInput` `flex: 1` | `flex: 1` itself equals `grow`'s `1 1 0%`, but `grow` also emits `min-h-0`; `.addressField` sets `min-height: 21px` with the same specificity as a utility class, so `grow` would make the result order-dependent. Kept in CSS (`addressInput` is an `input` flex item, not a container). |
| `.addressLabel` `flex: none; padding-left: 2px` | Flex-item `flex: none` plus a single-side padding on a library-free span; left in CSS, no prop covers `flex: none`. |
| `.fixed { flex: none; box-sizing: border-box; }` | `flex: none` and box sizing; `justify-content: center` moved to the `justify` prop. The module CSS is unlayered, so `.fixed`'s `flex: none` still wins if a cell has both `grow` and `width` (same precedence as the old second `.fixed` rule). |
| `.multiline .grow { flex-basis: 200px; }` | Explicit flex-basis override (record §2 lists `200px`). `grow` gives `flex: 1 1 0%`; this (0,2,0) selector still overrides the `flex-1` utility's basis whenever the row is `multiline`. |
| `.statusBar`, `.statusCell` `min-width: 0; min-height: 21px; box-sizing`, borders, colours, fonts, `line-height` | Sizing, colour, font and box declarations outside the props; `grow` adds `min-height: 0` on gaining cells, which does not change these auto-height cells. |
| `.fixed`, `.statusCell`, `.multiline` selector hooks | They carry `padding`, `flex-basis` and descendant overrides rather than the flex container declaration itself. |
| `.toolbarDivider`, `.addressText`, `.statusText` | Never flex (`width`, overflow/ellipsis, typography). |
| `.footer` `width: 100%; padding: ...` | On the `Frame` root, not a flex container; the inner `Flex` was already there. |

Note on `StatusBar.Cell`'s `grow` prop: the old `.grow { flex: 1 }` is
`flex: 1 1 0%`; the new `grow` is the same shorthand plus `min-width: 0;
min-height: 0` (cell already had `min-width: 0`), so a gaining cell renders
the same. `width !== undefined ? "center" : undefined` reproduces the old
`.fixed { justify-content: center }` with the default `flex-start` otherwise.

---

## 3. ComputerWindow

### Sources, size and consumers

- `src/features/ComputerWindow/ComputerWindow.module.scss` (242 lines): the
  module.
- `src/features/ComputerWindow/ComputerWindow.tsx` (1138 lines, the explorer
  feature; layout-relevant parts quoted only): its one consumer; renders
  `MenuBar`, `Toolbar`/`AddressBar`, a tree `ScrollArea`, a `ScrollView` with
  the icons grid or details list, `StatusBar multiline`, `MessageBox` dialogs.
- Nested module consumers: `Toolbar`, `AddressBar` and `StatusBar` from
  `WindowBars` (module 2); `ScrollArea` from
  `src/components/windows/ScrollArea.tsx`; library `ScrollView`,
  `AudioButton`, `TreeView`, `MessageBox` from `react95-tailwind`.

### Before — flex-related SCSS (exact quotes)

`ComputerWindow.module.scss` lines 3–10:

```scss
.wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}
```

Lines 19–25:

```scss
.content {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}
```

Lines 26–41 (shared non-flex declarations of `.file` and `.detailItem`):

```scss
.file,
.detailItem {
  color: var(--color-canvas-text);
  font: inherit;
  font-size: 12px;
  background: transparent;
  border: 1px solid transparent;
  cursor: default;
  min-width: 0;
  &[data-selected],
  &:focus {
    outline: 1px dotted var(--color-border-darkest);
    background: var(--color-header-background);
    color: var(--color-header-text);
  }
}
```

Lines 42–54:

```scss
.file {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: var(--space-4);
  padding: 6px 2px;
  overflow-wrap: anywhere;
  img {
    @include mixins.inline-image;
    width: 32px;
    height: 32px;
  }
}
```

Lines 72–78:

```scss
.body {
  display: flex;
  flex: 1 1 auto;
  gap: 4px;
  min-height: 0;
  padding-top: 3px;
}
```

Lines 80–85:

```scss
.treeScroll {
  flex: none;
  width: min(206px, 33%);
  min-height: 0;
  display: flex;
}
```

Lines 113–119:

```scss
.scroll {
  flex: 1;
  min-width: 0;
  min-height: 0;
  width: 100%;
  background-color: var(--color-canvas);
}
```

Lines 121–129 (a grid, stays CSS):

```scss
.grid {
  box-sizing: border-box;
  width: 100%;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: var(--space-4);
  align-content: start;
  padding: var(--space-4);
}
```

Lines 131–142:

```scss
.viewButton {
  flex: none;
  svg {
    @include mixins.inline-image;
    width: 16px;
    height: 16px;
    shape-rendering: crispEdges;
  }
  @include mixins.media-max-md {
    display: none;
  }
}
```

Lines 146–151:

```scss
.details {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 2px;
}
```

Lines 153–164 (a grid; stays CSS):

```scss
.detailHeader,
.detailItem {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 74px 150px;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  @include mixins.media-max-md {
    grid-template-columns: minmax(0, 1fr) 74px;
  }
}
```

Lines 173–200:

```scss
.detailHeaderCell {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  height: 21px;
  padding: 0 7px;
  border: 0;
  background: var(--color-material);
  box-shadow: var(--shadow-out);
  color: var(--color-material-text);
  font: inherit;
  font-size: 12px;
  text-align: left;
  white-space: nowrap;
  cursor: default;
  &:focus-visible {
    outline: 1px dotted var(--color-border-darkest);
    outline-offset: -5px;
  }
  @include mixins.media-max-md {
    height: 32px;
  }
}

.detailHeaderCell.detailSize {
  justify-content: flex-end;
}
```

Lines 202–214:

```scss
.detailItem {
  height: 21px;
  padding: 0 5px;
  text-align: left;
  @include mixins.media-max-md {
    height: 40px;
  }
  img {
    width: 16px;
    height: 16px;
    flex: none;
  }
}
```

Lines 216–226:

```scss
.detailName {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
```

Lines 228–242 (not flex containers; unchanged):

```scss
.detailSize {
  padding-right: 10px;
  text-align: right;
  white-space: nowrap;
}

.detailType {
  padding-left: 7px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  @include mixins.media-max-md {
    display: none;
  }
}
```

### Before — real JSX usage (layout-relevant parts of `ComputerWindow.tsx`)

Lines 821–828:

```tsx
    <section
      className={styles.wrapper}
      aria-label={t("computer.label")}
      data-explorer-drive={place.kind === "drive" ? place.drive : undefined}
      onPointerMove={trackPointer}
      onPointerDown={trackPointer}
    >
      <div className={styles.content} inert={dialog !== undefined}>
```

Lines 836–853 (already quoted as WindowBars call site; shown for context):

```tsx
        <Toolbar>
          <AudioButton
            size="sm"
            aria-label={t("computer.up")}
            disabled={!parent}
            onClick={() => {
              if (parent) navigate(parent);
            }}
          >
            ↑
          </AudioButton>
          <AddressBar
            value={addressValue}
            icon={addressIcon(place)}
            aria-label={t("computer.location")}
            onSubmit={handleAddressSubmit}
            onInputKeyDown={handleAddressKeyDown}
          />
```

(the two view `AudioButton`s, lines 854–877, follow; their
`className={styles.viewButton}` is at lines 857 and 869; `</Toolbar>` is
line 878).

Lines 879–881:

```tsx
        <div className={styles.body}>
          {showTree && !isMobile && (
            <ScrollArea target={treePaneRef} className={styles.treeScroll}>
```

Lines 900–906:

```tsx
          <ScrollView scrollbars="drawn" className={styles.scroll}>
            {view === "icons" ? (
              <div className={styles.grid}>
                {items.map((item) => (
                  <button
                    type="button"
                    className={styles.file}
```

Lines 920–929:

```tsx
              <div className={styles.details}>
                <div role="row" className={styles.detailHeader}>
                  {columns.map(({ column, label, className }) => {
                    const active = sort.column === column;
                    return (
                      <button
                        key={column}
                        type="button"
                        role="columnheader"
                        className={`${styles.detailHeaderCell}${className ? ` ${className}` : ""}`}
```

Lines 942–957:

```tsx
                  <button
                    type="button"
                    className={styles.detailItem}
                    key={item.key}
                    data-selected={item.key === selectedKey || undefined}
                    onDoubleClick={() => handleItemDoubleClick(item)}
                    onClick={(event) => handleItemClick(item, event.detail)}
                    aria-label={itemAriaLabel(item)}
                  >
                    <span className={styles.detailName}>
                      <img src={item.icon} alt="" />
                      <span>{item.name}</span>
                    </span>
                    <span className={styles.detailSize}>{sizeLabel(item)}</span>
                    <span className={styles.detailType}>{item.typeText}</span>
                  </button>
```

Lines 857 and 869 (`className={styles.viewButton}` on the `AudioButton`s opened at
lines 854 and 866):

```tsx
            className={styles.viewButton}
```

Lines 964–989 (`StatusBar multiline`; `StatusBar.Cell` itself is in module 2):

```tsx
        <StatusBar multiline>
          <StatusBar.Cell grow>
            {items.length} {items.length === 1 ? t("computer.object") : t("computer.objects")}
          </StatusBar.Cell>
          {placeDrive?.drive === "D" && (
            <StatusBar.Cell>{t("computer.readOnlyStatus")}</StatusBar.Cell>
          )}
          {placeDrive?.drive === "A" && (
            <StatusBar.Cell grow role="status">
              {workspace
                ? workspaceMessageText(workspace.notice, t as unknown as WorkspaceTranslator)
                : t("computer.loading")}
            </StatusBar.Cell>
          )}
          {placeDrive?.drive === "D" && (
            <StatusBar.Cell grow={showReadDisc} role="status" aria-live="polite">
              {showReadDisc ? (
                <>
                  <DiscLoader size={16} /> {t("computer.readingDriveD")}
                </>
              ) : (
                ""
              )}
            </StatusBar.Cell>
          )}
        </StatusBar>
```

### After — JSX

Imports add `Flex` from `react95-tailwind`; `trackPointer` keeps its
signature (`function trackPointer(event: ReactPointerEvent<HTMLElement>)`,
line 303), which is assignable to the `HTMLDivElement`-typed handlers on
`FlexProps`.

Root (lines 821–830 →):

```tsx
    <Flex
      as="section"
      direction="column"
      align="stretch"
      className={styles.wrapper}
      aria-label={t("computer.label")}
      data-explorer-drive={place.kind === "drive" ? place.drive : undefined}
      onPointerMove={trackPointer}
      onPointerDown={trackPointer}
    >
      <Flex direction="column" align="stretch" className={styles.content} inert={dialog !== undefined}>
        <MenuBar ... />
        <Toolbar>
          ... unchanged ...
        </Toolbar>
        <Flex align="stretch" gap={4} padding="3px 0 0" className={styles.body}>
          {showTree && !isMobile && (
            <ScrollArea target={treePaneRef} className={styles.treeScroll}>
              ... unchanged ...
            </ScrollArea>
          )}
          <ScrollView scrollbars="drawn" className={styles.scroll}>
            {view === "icons" ? (
              <div className={styles.grid}>
                {items.map((item) => (
                  <Flex
                    as="button"
                    type="button"
                    key={item.key}
                    direction="column"
                    align="center"
                    gap="var(--space-4)"
                    padding="6px 2px"
                    className={styles.file}
                    data-selected={item.key === selectedKey || undefined}
                    onDoubleClick={() => handleItemDoubleClick(item)}
                    onClick={(event) => handleItemClick(item, event.detail)}
                    aria-label={itemAriaLabel(item)}
                  >
                    <img src={item.icon} alt="" />
                    <span>{item.name}</span>
                  </Flex>
                ))}
                {!items.length && <p className={styles.empty}>{emptyMessage}</p>}
              </div>
            ) : (
              <Flex direction="column" align="stretch" padding={2} className={styles.details}>
                <div role="row" className={styles.detailHeader}>
                  {columns.map(({ column, label, className }) => {
                    const active = sort.column === column;
                    return (
                      <Flex
                        as="button"
                        key={column}
                        type="button"
                        role="columnheader"
                        align="center"
                        gap={4}
                        padding="0 7px"
                        className={`${styles.detailHeaderCell}${className ? ` ${className}` : ""}`}
                        aria-sort={
                          active ? (sort.ascending ? "ascending" : "descending") : undefined
                        }
                        onClick={() => changeSort(column)}
                      >
                        <span>{label}</span>
                        {active && <span aria-hidden="true">{sort.ascending ? "▲" : "▼"}</span>}
                      </Flex>
                    );
                  })}
                </div>
                {sortedItems.map((item) => (
                  <button
                    type="button"
                    className={styles.detailItem}
                    key={item.key}
                    data-selected={item.key === selectedKey || undefined}
                    onDoubleClick={() => handleItemDoubleClick(item)}
                    onClick={(event) => handleItemClick(item, event.detail)}
                    aria-label={itemAriaLabel(item)}
                  >
                    <Flex as="span" align="center" gap={5} className={styles.detailName}>
                      <img src={item.icon} alt="" />
                      <span>{item.name}</span>
                    </Flex>
                    <span className={styles.detailSize}>{sizeLabel(item)}</span>
                    <span className={styles.detailType}>{item.typeText}</span>
                  </button>
                ))}
                {!items.length && <p className={styles.empty}>{emptyMessage}</p>}
              </Flex>
            )}
          </ScrollView>
        </Flex>
        <StatusBar multiline>
          ... unchanged ...
        </StatusBar>
      </Flex>
```

`AudioButton`'s `className={styles.viewButton}` stays; `StatusBar.Cell` is
rewritten once in module 2 and keeps its call sites here unchanged.

### After — CSS that remains in `ComputerWindow.module.scss`

```scss
.wrapper {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}

.pointerDisc { ... unchanged ... }

.content {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}

.file,
.detailItem {
  color: var(--color-canvas-text);
  font: inherit;
  font-size: 12px;
  background: transparent;
  border: 1px solid transparent;
  cursor: default;
  min-width: 0;
  &[data-selected],
  &:focus {
    outline: 1px dotted var(--color-border-darkest);
    background: var(--color-header-background);
    color: var(--color-header-text);
  }
}

.file {
  overflow-wrap: anywhere;
  img {
    @include mixins.inline-image;
    width: 32px;
    height: 32px;
  }
}

.empty { ... unchanged ... }
.copyList { ... unchanged grid ... }

.body {
  flex: 1 1 auto;
  min-height: 0;
}

.treeScroll {
  flex: none;
  width: min(206px, 33%);
  min-height: 0;
  display: flex;
}

.treePane { ... unchanged ... }
.tree { ... unchanged ... }

.scroll {
  flex: 1;
  min-width: 0;
  min-height: 0;
  width: 100%;
  background-color: var(--color-canvas);
}

.grid { ... unchanged grid ... }

.viewButton { ... unchanged ... }

.details {
  min-width: 0;
}

.detailHeader,
.detailItem { ... unchanged grid ... }

.detailHeader { ... unchanged ... }

.detailHeaderCell {
  min-width: 0;
  height: 21px;
  border: 0;
  background: var(--color-material);
  box-shadow: var(--shadow-out);
  color: var(--color-material-text);
  font: inherit;
  font-size: 12px;
  text-align: left;
  white-space: nowrap;
  cursor: default;
  &:focus-visible {
    outline: 1px dotted var(--color-border-darkest);
    outline-offset: -5px;
  }
  @include mixins.media-max-md {
    height: 32px;
  }
}

.detailHeaderCell.detailSize {
  justify-content: flex-end;
}

.detailItem { ... unchanged ... }

.detailName {
  min-width: 0;
  > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.detailSize { ... unchanged ... }
.detailType { ... unchanged ... }
```

### What stays outside and why — ComputerWindow

| Leftover | Why it is not a prop |
| --- | --- |
| `.wrapper`, `.content`, `.body` `flex: 1 1 auto`, `min-height: 0`, `position`, `overflow` | `flex: 1 1 auto` is outside the props (record §2); `grow` would change the basis to `0%` through the window column and the scroll chain. |
| `.treeScroll` `flex: none; width: min(206px, 33%); min-height: 0; display: flex` | Flex item + fixed width + `display: flex` on the root of `ScrollArea` (a plain `div` wrapper that receives only `className`); the tree pane is conditionally rendered. |
| `.scroll` `flex: 1` | Root of the library `ScrollView`; `flex: 1` is on the component's root via `className` (flex item, and `grow` adds `min-h-0`). |
| `.viewButton` `flex: none`, media query `display: none` | `AudioButton` library root; responsive override and `flex: none`. |
| `.grid`, `.copyList` `display: grid` + grid `gap`, `padding`, `align-content` | Grid containers, not flex; the `gap`/`padding` props only describe flex layout on `Flex`. |
| `.detailHeader, .detailItem` `display: grid` | The header row and each details row are grids; only the elements inside them (`.detailHeaderCell`, `.detailName`) became `Flex`. |
| `.detailHeaderCell.detailSize { justify-content: flex-end }` | Column modifier keyed on the shared `.detailSize` class (also used by the data-cell `span`); kept as a CSS selector, which still beats the `justify-start` utility at (0,2,0). |
| `.detailHeaderCell` `height: 21px` + `@include media-max-md { height: 32px }`, `min-width: 0`, border/shadow/font/focus | Sizing, responsive override and states; `padding: 0 7px` moved to the prop. |
| `.detailItem` `height`, `padding`, media height, `img { flex: none }` | Grid row with responsive height; `img` `flex: none` inside a grid container has no flex effect and is unchanged. |
| `.detailSize { padding-right: 10px }`, `.detailType { padding-left: 7px; ... }` + media | Single-side padding and text overflow on cell spans inside the grid row; media `display: none` on type. |
| `.file, .detailItem` shared colour/font/border/state block, `.file` `overflow-wrap` and `img` sizing | Non-flex declarations shared by the icon button and the details row; `.file`'s flex container declarations moved to props. |
| `.pointerDisc`, `.tree`, `.treePane`, `.empty`, `.detailHeader` | Position/overflow/typography/grid-column; none is a flex container. |

---

## Verification (run on this file)

- Every opening `Flex` tag in the After snippets (27 on disk, counting the
  Before `WindowFooter` quote once overall: 12 in KeyboardProperties, 7 in
  WindowBars, 7 in ComputerWindow; After-only counts 12 / 7 / 7) and
  `VisuallyHidden` tag (2, both in KeyboardProperties) was parsed for its
  attribute names. All attributes are either settled API props (`as`,
  `direction`, `wrap`, `justify`, `align`, `alignContent`, `gap`, `grow`,
  `padding`, `className`, `style`, `key`) or ordinary HTML/ARIA/data
  attributes passed through as today (`role`, `aria-label`,
  `aria-labelledby`, `aria-sort`, `type`, `disabled`, `onClick`,
  `onDoubleClick`, `onPointerMove`, `onPointerDown`, `inert`, `title`,
  `data-explorer-drive`, `data-selected`, `data-testid`). No other prop name
  appears; nothing outside the record's API is invented.
- All 95 whitespace-normalized Before quotes (SCSS and JSX, per module,
  against the portfolio sources listed at the top) are substrings of the real
  files: 95 checked, 0 not found.
- `git -C ../yethranayeh.github.io status --porcelain` before and after this
  file was written is identical (22 entries, sha256 of the listing
  `762cfc84a38f9f09ccecdb6b67587d33279362834d2038200abe4034977cd124`); the
  portfolio has unrelated pre-existing working-tree changes that were not
  touched. SHA-256 of the three read modules is unchanged (KeyboardProperties
  `8b237030...`, WindowBars `8eeded03...`, ComputerWindow `e9220ee5...`).
