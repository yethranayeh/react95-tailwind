// Theme-scope fixture: proves that ThemeProvider scopes actually change computed
// colours and bevels, for named themes and for a custom Theme object.
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/global.css';
import { Button, Frame, ThemeProvider, useTheme } from '../../../src/index';
import { themes } from '../../../src/TailwindTheme/themes';

// Module scope so the object identity is stable across renders.
const custom = {
  ...themes.blue,
  name: 'custom',
  material: 'rgb(1, 2, 3)',
  borderLight: 'rgb(2, 4, 6)',
};

function HookProbe() {
  const { theme } = useTheme();
  return (
    <span
      data-testid="hook"
      data-name={theme.name}
      data-material={theme.material}
    />
  );
}

function App() {
  const [blueTheme, setBlueTheme] = useState('blue');
  const [inner, setInner] = useState(true);

  useEffect(() => {
    window.__themeTest = {
      setBlue(name) {
        setBlueTheme(name);
      },
      setInner(value) {
        setInner(value);
      },
    };
  }, []);

  return (
    <>
      <Frame data-testid="plain">Aa</Frame>

      <ThemeProvider theme={blueTheme}>
        <Frame data-testid="blue">Aa</Frame>
        <Button data-testid="blue-button">OK</Button>
        <HookProbe />
      </ThemeProvider>

      <ThemeProvider theme={custom}>
        <Frame data-testid="custom">Aa</Frame>
      </ThemeProvider>

      <ThemeProvider theme="original">
        <Frame data-testid="outer">Aa</Frame>
        {inner ? (
          <ThemeProvider theme="candy">
            <Frame data-testid="inner">Aa</Frame>
          </ThemeProvider>
        ) : (
          <Frame data-testid="inner">Aa</Frame>
        )}
      </ThemeProvider>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
