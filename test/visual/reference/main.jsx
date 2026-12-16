// Reference document: react95@4.0.0 on React 18, inside its own iframe realm.
//
// This fixture never touches the repository's src. It consumes react95 exactly as
// published, with the shared case/theme/layout data (those modules deliberately import
// no React: the two sides resolve React from different trees).
import { useEffect, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, createGlobalStyle } from 'styled-components';
import { Frame, Button, Window, WindowHeader, WindowContent, GroupBox, TextInput, Radio, Checkbox, MenuList, MenuListItem, Select, SelectNative, Tabs, Tab, TabBody, Tooltip, Slider, TreeView, Anchor, Separator, Handle, Avatar, Monitor, Hourglass, Toolbar, AppBar, styleReset, ScrollView, Table, TableHead, TableBody, TableRow, TableHeadCell, TableDataCell, NumberInput, ColorInput, DatePicker__UNSTABLE, Counter, ProgressBar } from 'react95';
import rawThemes from 'react95/dist/themes';
import msSansSerifUrl from 'react95/dist/fonts/ms_sans_serif.woff2?url';
import msSansSerifBoldUrl from 'react95/dist/fonts/ms_sans_serif_bold.woff2?url';
import { CASES, STAGES, casesFor } from '../cases.mjs';
import { cellStyle, stageStyle } from '../layout.mjs';

// `react95/dist/themes` is CJS only (there is no dist/themes/index.mjs). A default
// import of a CJS module is its module.exports object; the `default` fallback covers
// an interop wrapper if the bundler ever adds one.
const themeMap =
  rawThemes && rawThemes.default && rawThemes.default.original
    ? rawThemes.default
    : rawThemes;

// Sorted theme names; asserted against COMPARISON_THEMES by the harness.
const themeNames = Object.keys(themeMap).sort();
const caseIds = CASES.map((entry) => entry.id);

// One global stylesheet: the reference's own reset, then the two font faces and the
// two-family stack. The stack is spelled identically on the fork side, which is why
// both documents declare `'ms_sans_serif', sans-serif` rather than the README's single
// family.
const GlobalStyle = createGlobalStyle`
  ${styleReset}

  @font-face {
    font-family: 'ms_sans_serif';
    src: url('${msSansSerifUrl}') format('woff2');
    font-weight: 400;
    font-style: normal;
  }

  @font-face {
    font-family: 'ms_sans_serif';
    src: url('${msSansSerifBoldUrl}') format('woff2');
    font-weight: bold;
    font-style: normal;
  }

  body {
    font-family: 'ms_sans_serif', sans-serif;
  }
`;

// `data-subject` goes on the one element the case names (see cases.mjs): the whole cell
// is screenshotted, but the probe, the DOM tree and the aria snapshot read that element.
const markSubject = (entry, part) => (entry.subject === part ? { 'data-subject': '' } : {});

// One composed Window, built from the case's own fields so the fork fixture renders the
// same tree with the same props.
function WindowCase({ entry }) {
  const header = entry.header ? (
    <WindowHeader active={entry.header.active ?? true} {...markSubject(entry, 'window-header')}>
      {entry.header.text}
      {entry.header.button ? (
        <Button {...markSubject(entry, 'button')}>{entry.header.button}</Button>
      ) : null}
    </WindowHeader>
  ) : null;

  const content = entry.content ? (
    <WindowContent {...markSubject(entry, 'window-content')}>
      {entry.content.span ? <span /> : entry.content.text}
    </WindowContent>
  ) : null;

  return (
    <Window {...entry.props} {...markSubject(entry, 'window')}>
      {header}
      {content}
    </Window>
  );
}

// One MenuList, built from the case's own fields so the fork fixture renders the same
// tree with the same props: `data-subject` goes on the list or on the one item the case
// names.
function MenuCase({ entry }) {
  return (
    <MenuList {...entry.listProps} {...markSubject(entry, 'menu')}>
      {entry.items.map((item, index) => (
        <MenuListItem
          key={index}
          {...item.props}
          {...(entry.subject === 'menuitem' && index === entry.subjectIndex
            ? { 'data-subject': '' }
            : {})}
        >
          {item.switch ? <Checkbox label='Extra' /> : item.text}
        </MenuListItem>
      ))}
    </MenuList>
  );
}

// One Select control, built from the case's own fields so the fork fixture renders the
// same tree with the same props. Both libraries spread the props they do not consume
// onto the measured element -- the custom control's trigger or the native `select` -- so
// `data-subject` lands there and never on the wrapper.
function SelectCase({ entry }) {
  const Control = entry.component === 'native' ? SelectNative : Select;
  return <Control {...entry.props} options={entry.options} {...markSubject(entry, entry.subject)} />;
}

// One Tabs-stage tree, built from the case's own fields so the fork fixture renders the
// same one: the list root, a tab inside it, or a standalone Tab or TabBody.
function TabsCase({ entry }) {
  if (entry.component === 'tab') {
    return (
      <Tab {...entry.props} {...markSubject(entry, 'tab')}>
        {entry.text}
      </Tab>
    );
  }

  if (entry.component === 'tabbody') {
    return (
      <TabBody {...entry.props} {...markSubject(entry, 'tabbody')}>
        {entry.text}
      </TabBody>
    );
  }

  return (
    <Tabs {...entry.props} {...markSubject(entry, 'tablist')}>
      {entry.tabs.map((tab, index) => (
        <Tab
          key={index}
          value={tab.value ?? index}
          {...tab.props}
          {...(entry.subject === 'tab' && index === entry.subjectIndex
            ? { 'data-subject': '' }
            : {})}
        >
          {tab.text}
        </Tab>
      ))}
    </Tabs>
  );
}

// One Tooltip-stage tree, built from the case's own fields so the fork fixture renders
// the same one: `data-subject` goes on the tip span (both libraries spread their
// remaining props onto it), or on the Button child.
function TooltipCase({ entry }) {
  const child =
    entry.subject === 'button' ? (
      <Button {...markSubject(entry, 'button')}>Hover me</Button>
    ) : (
      <span>Hover me</span>
    );
  return (
    <Tooltip position={entry.position} text='Tooltip text' {...markSubject(entry, 'tip')}>
      {child}
    </Tooltip>
  );
}

// One Slider-stage tree, built from the case's own fields so the reference fixture
// renders the same one: `data-subject` goes on the wrapper `div` (both libraries spread
// their remaining props onto it), and the cell still screenshots the whole track.
function SliderCase({ entry }) {
  return <Slider {...entry.props} {...markSubject(entry, 'slider')} />;
}

// One TreeView-stage tree, built from the case's own fields so the fork fixture renders
// the same one. react95@4.0.0 spreads none of its remaining props, so `data-subject` is
// marked through the forwarded ref -- on the root `ul`, on its first branch `summary`, or
// on its first leaf `li > button` -- and never through a wrapper the library does not
// render.
function TreeCase({ entry }) {
  const mark = useCallback(
    (element) => {
      if (!element) return;
      const target =
        entry.subject === 'summary'
          ? element.querySelector('summary')
          : entry.subject === 'control'
          ? element.querySelector('li > button')
          : element;
      if (target) target.setAttribute('data-subject', '');
    },
    [entry.subject]
  );

  return <TreeView ref={mark} {...entry.props} tree={entry.tree} />;
}

// The six primitives of the Primitives stage, selected by the case's `component`.
const PRIMITIVES = {
  anchor: Anchor,
  separator: Separator,
  handle: Handle,
  avatar: Avatar,
  monitor: Monitor,
  hourglass: Hourglass,
};

// One Primitives-stage tree, built from the case's own fields so the fork fixture
// renders the same one. All six components spread their remaining props onto the
// measured element, so `data-subject` lands there directly and never on a wrapper.
function PrimitivesCase({ entry }) {
  const Component = PRIMITIVES[entry.component];
  return (
    <Component {...entry.props} data-subject=''>
      {entry.children}
    </Component>
  );
}

// One Toolbar-stage tree, built from the case's own fields so the fork fixture renders
// the same one: `data-subject` goes on the toolbar root (both libraries spread their
// remaining props onto it) or on the first Button (`subject: 'button'`).
function ToolbarCase({ entry }) {
  const content = [];
  entry.buttons.forEach((label, index) => {
    if (index === 1 && entry.input) {
      content.push(<TextInput key='input' placeholder={entry.input} />);
    }
    content.push(
      <Button
        key={`button-${index}`}
        {...(entry.subject === 'button' && index === 0 ? { 'data-subject': '' } : {})}
      >
        {label}
      </Button>
    );
  });
  if (entry.popup) {
    content.push(
      <Button key='popup' aria-haspopup='listbox'>
        {entry.popup}
      </Button>
    );
  }
  return (
    <Toolbar {...entry.props} {...markSubject(entry, 'toolbar')}>
      {content}
    </Toolbar>
  );
}

// One AppBar-stage tree, built from the case's own fields so the fork fixture renders
// the same one: `data-subject` goes on the AppBar root, and `wrapper` is the inline
// style of the containing-block div when the case asks for one.
function AppBarCase({ entry }) {
  const appBar = (
    <AppBar {...entry.props} {...markSubject(entry, 'appbar')}>
      <Toolbar>
        <Button>Bold</Button>
        <Button>Italic</Button>
      </Toolbar>
    </AppBar>
  );
  return entry.wrapper ? <div style={entry.wrapper}>{appBar}</div> : appBar;
}

// One ScrollView case, built from the case's own fields so the other fixture renders the
// same tree: `data-subject` goes on the outer `div` both libraries spread their remaining
// props onto, and the cell screenshots the whole scroll region.
function ScrollViewCase({ entry }) {
  return (
    <ScrollView {...entry.props} {...markSubject(entry, 'scrollview')}>
      {Array.from({ length: entry.lines }, (_, index) => (
        <p key={index} style={{ width: entry.wide ? '400px' : '100%', margin: 0 }}>
          React95 scrolls
        </p>
      ))}
    </ScrollView>
  );
}

// One Table-stage tree, built from the case's own fields so the other fixture renders the
// same one: `data-subject` goes on the `table` (Table spreads its remaining props there),
// the first body `tr` (TableRow spreads there), or the `th` at `subjectIndex`
// (TableHeadCell spreads there). A clickable header gets a no-op onClick only when the
// case sets `interactive`, so the fork's keyboard-operable header path is exercised.
function TableCase({ entry }) {
  return (
    <Table {...markSubject(entry, 'table')}>
      <TableHead>
        <TableRow>
          {entry.head.map((cell, index) => (
            <TableHeadCell
              key={index}
              sort={cell.sort}
              disabled={cell.disabled}
              onClick={cell.interactive ? () => {} : undefined}
              {...(entry.subject === 'headcell' && index === entry.subjectIndex
                ? { 'data-subject': '' }
                : {})}
            >
              {cell.text}
            </TableHeadCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {entry.rows.map((row, rowIndex) => (
          <TableRow
            key={rowIndex}
            {...(entry.subject === 'row' && rowIndex === 0 ? { 'data-subject': '' } : {})}
          >
            {row.map((text, cellIndex) => (
              <TableDataCell key={cellIndex}>{text}</TableDataCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// One DatePicker-stage tree, built from the case's own fields so the fork fixture
// renders the same one. The DatePicker is a full Window (~278x409 px), so the fixtures
// scale it by `entry.scale` inside the 200x120 cell; `data-subject` is marked through the
// forwarded ref on the Window root.
function DatePickerCase({ entry }) {
  const markSubject = useCallback((element) => {
    if (!element) return;
    element.setAttribute('data-subject', '');
  }, []);

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <div style={{ transform: `scale(${entry.scale})`, transformOrigin: 'top left' }}>
        <DatePicker__UNSTABLE
          ref={markSubject}
          {...entry.props}
          onAccept={entry.callbacks ? () => {} : undefined}
          onCancel={entry.callbacks ? () => {} : undefined}
        />
      </div>
    </div>
  );
}

// One Display-stage tree, built from the case's own fields so the other fixture renders
// the same one: both libraries spread their remaining props onto the component root, so
// `data-subject` lands there directly.
function DisplayCase({ entry }) {
  const Component = entry.component === 'counter' ? Counter : ProgressBar;
  return <Component {...entry.props} data-subject='' />;
}

function Case({ entry, index }) {
  let subject;
  if (entry.stage === 'frame') {
    subject = (
      <Frame {...entry.props} {...markSubject(entry, 'frame')}>
        {entry.text}
      </Frame>
    );
  } else if (entry.stage === 'window') {
    subject = <WindowCase entry={entry} />;
  } else if (entry.stage === 'form') {
    subject =
      entry.component === 'textinput' ? (
        <TextInput {...entry.props} {...markSubject(entry, 'input')} />
      ) : (
        <GroupBox {...entry.props} label={entry.label} {...markSubject(entry, 'groupbox')}>
          {entry.content}
        </GroupBox>
      );
  } else if (entry.stage === 'switch') {
    // Both libraries spread their remaining props onto the hidden native input, so
    // `data-subject` lands on the control's real <input> element.
    const Control = entry.component === 'radio' ? Radio : Checkbox;
    subject = <Control {...entry.props} label={entry.label} {...markSubject(entry, 'input')} />;
  } else if (entry.stage === 'menu') {
    subject = <MenuCase entry={entry} />;
  } else if (entry.stage === 'select') {
    subject = <SelectCase entry={entry} />;
  } else if (entry.stage === 'tabs') {
    subject = <TabsCase entry={entry} />;
  } else if (entry.stage === 'tooltip') {
    subject = <TooltipCase entry={entry} />;
  } else if (entry.stage === 'slider') {
    subject = <SliderCase entry={entry} />;
  } else if (entry.stage === 'tree') {
    subject = <TreeCase entry={entry} />;
  } else if (entry.stage === 'primitives') {
    subject = <PrimitivesCase entry={entry} />;
  } else if (entry.stage === 'toolbar') {
    subject =
      entry.component === 'appbar' ? <AppBarCase entry={entry} /> : <ToolbarCase entry={entry} />;
  } else if (entry.stage === 'table') {
    subject =
      entry.component === 'scrollview' ? (
        <ScrollViewCase entry={entry} />
      ) : (
        <TableCase entry={entry} />
      );
  } else if (entry.stage === 'inputs') {
    // Both libraries spread their remaining props onto the measured element: NumberInput's
    // wrapper `div`, ColorInput's native `input[type=color]`.
    subject =
      entry.component === 'numberinput' ? (
        <NumberInput {...entry.props} {...markSubject(entry, 'wrapper')} />
      ) : (
        <ColorInput {...entry.props} {...markSubject(entry, 'input')} />
      );
  } else if (entry.stage === 'datepicker') {
    subject = <DatePickerCase entry={entry} />;
  } else if (entry.stage === 'display') {
    subject = <DisplayCase entry={entry} />;
  } else {
    const button = (
      <Button {...entry.props} {...markSubject(entry, 'button')}>
        {entry.text}
      </Button>
    );
    subject = entry.form ? (
      <form onSubmit={(event) => event.preventDefault()}>{button}</form>
    ) : (
      button
    );
  }

  return (
    <div data-case={entry.id} style={cellStyle(index)}>
      {subject}
    </div>
  );
}

function App() {
  const [stage, setStageState] = useState('frame');
  const [themeName, setThemeName] = useState('original');
  const stageRef = useRef(stage);
  stageRef.current = stage;

  // "Once applied": the dataset flag is written after the commit that carries the value.
  useLayoutEffect(() => {
    document.documentElement.dataset.visualStage = stage;
  }, [stage]);

  useLayoutEffect(() => {
    document.documentElement.dataset.visualTheme = themeName;
  }, [themeName]);

  useEffect(() => {
    window.__visual = {
      themes: themeNames,
      cases: caseIds,
      stages: STAGES,
      setTheme(name) {
        setThemeName(name);
      },
      setStage(name) {
        if (!STAGES.includes(name)) {
          throw new Error(`Unknown stage: ${name}`);
        }
        setStageState(name);
      },
      get stage() {
        return stageRef.current;
      },
    };

    window.__visualReady = new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.fonts.ready.then(() => resolve());
        });
      });
    });
  }, []);

  return (
    <>
      <GlobalStyle />
      <ThemeProvider theme={themeMap[themeName]}>
        <div style={stageStyle()}>
          {casesFor(stage).map((entry, index) => (
            <Case key={entry.id} entry={entry} index={index} />
          ))}
        </div>
      </ThemeProvider>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
