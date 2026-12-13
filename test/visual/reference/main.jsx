// Reference document: react95@4.0.0 on React 18, inside its own iframe realm.
//
// This fixture never touches the repository's src. It consumes react95 exactly as
// published, with the shared case/theme/layout data (those modules deliberately import
// no React: the two sides resolve React from different trees).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, createGlobalStyle } from 'styled-components';
import { Frame, Button, styleReset } from 'react95';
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

function Case({ entry, index }) {
  const subjectProps = { ...entry.props, 'data-subject': '' };

  let subject;
  if (entry.stage === 'frame') {
    subject = <Frame {...subjectProps}>{entry.text}</Frame>;
  } else {
    const button = <Button {...subjectProps}>{entry.text}</Button>;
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
