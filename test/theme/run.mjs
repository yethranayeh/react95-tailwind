// Theme-scope check: builds the fixture, serves it from one origin, drives Chromium and
// asserts the computed colours of themed subtrees. Separate from test/visual (R95-8),
// which is a pixel comparison against react95@4.0.0.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const themeRoot = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const outDir = path.join(themeRoot, '.out');
const config = path.join(themeRoot, 'fixture', 'vite.config.mjs');

const HOST = '127.0.0.1';
const PORT = 5189;
const VIEWPORT = { width: 800, height: 600 };

const CONTENT_TYPES = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

class AssertionFailure extends Error {
  constructor(label, expected, actual) {
    super(label);
    this.label = label;
    this.expected = expected;
    this.actual = actual;
  }
}

const passed = [];

function check(label, expected, actual) {
  if (expected !== actual) {
    throw new AssertionFailure(label, expected, actual);
  }
  passed.push(label);
  console.log(`PASS ${label}: ${actual}`);
}

async function build() {
  execFileSync(
    process.execPath,
    [path.join(repoRoot, 'node_modules/vite/bin/vite.js'), 'build', '--config', config, '--logLevel', 'warn'],
    { cwd: repoRoot, stdio: 'inherit' }
  );
}

async function stylesheets() {
  const files = await readdir(outDir, { recursive: true });
  return files
    .filter((file) => file.endsWith('.css'))
    .sort()
    .map((file) => `/${file.split(path.sep).join('/')}`);
}

function page(stylesheetHrefs) {
  const links = stylesheetHrefs
    .map((href) => `<link rel="stylesheet" href="${href}">`)
    .join('');
  return `<!doctype html>
<html>
<head><meta charset="utf-8"><style>html,body{margin:0;padding:0}*,*::before,*::after{transition:none!important;animation:none!important}</style>${links}</head>
<body><div id="root"></div><script type="module" src="/main.js"></script></body>
</html>
`;
}

async function startServer() {
  const document = page(await stylesheets());
  const server = createServer(async (request, response) => {
    const pathname = decodeURIComponent(
      new URL(request.url ?? '/', `http://${HOST}:${PORT}`).pathname
    );

    const send = (status, body, contentType) => {
      response.writeHead(status, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
      response.end(body);
    };

    if (pathname === '/' || pathname === '/index.html') {
      send(200, document, CONTENT_TYPES['.html']);
      return;
    }

    const filePath = path.resolve(outDir, `.${pathname}`);
    if (filePath !== outDir && !filePath.startsWith(`${outDir}${path.sep}`)) {
      send(403, 'forbidden', 'text/plain; charset=utf-8');
      return;
    }

    let body;
    try {
      body = await readFile(filePath);
    } catch {
      send(404, `not found: ${pathname}`, 'text/plain; charset=utf-8');
      return;
    }
    const contentType = CONTENT_TYPES[path.extname(filePath)] ?? 'application/octet-stream';
    send(200, body, contentType);
  });

  await new Promise((resolve) => server.listen(PORT, HOST, resolve));
  return { server, url: `http://${HOST}:${PORT}/` };
}

const styleOf = (page, testId, property, pseudo = null) =>
  page.evaluate(
    ({ testId, property, pseudo }) => {
      const element = document.querySelector(`[data-testid="${testId}"]`);
      if (!element) throw new Error(`no element with data-testid="${testId}"`);
      return getComputedStyle(element, pseudo)[property];
    },
    { testId, property, pseudo }
  );

const textOf = (page, testId, attribute) =>
  page.evaluate(
    ({ testId, attribute }) =>
      document.querySelector(`[data-testid="${testId}"]`).dataset[attribute],
    { testId, attribute }
  );

async function run(page) {
  // 1. Outside any provider: the document default (`original`).
  check('plain frame background', 'rgb(198, 198, 198)', await styleOf(page, 'plain', 'backgroundColor'));
  check('plain frame border top', 'rgb(223, 223, 223)', await styleOf(page, 'plain', 'borderTopColor'));

  // 2. A named theme scope, including the Button's ::before bevel layer.
  check('blue frame background', 'rgb(166, 202, 240)', await styleOf(page, 'blue', 'backgroundColor'));
  check('blue frame border top', 'rgb(166, 202, 240)', await styleOf(page, 'blue', 'borderTopColor'));
  check(
    'blue button bevel border top',
    'rgb(211, 228, 248)',
    await styleOf(page, 'blue-button', 'borderTopColor', '::before')
  );

  // 3. A custom Theme object, and the sibling outside its scope.
  check('custom frame background', 'rgb(1, 2, 3)', await styleOf(page, 'custom', 'backgroundColor'));
  check('custom frame border top', 'rgb(2, 4, 6)', await styleOf(page, 'custom', 'borderTopColor'));
  check('plain frame unaffected by custom', 'rgb(198, 198, 198)', await styleOf(page, 'plain', 'backgroundColor'));

  // 4. Nested scopes: the inner one wins inside its own subtree only.
  check('nested outer frame background', 'rgb(198, 198, 198)', await styleOf(page, 'outer', 'backgroundColor'));
  check('nested inner frame background', 'rgb(229, 164, 203)', await styleOf(page, 'inner', 'backgroundColor'));
  check('nested inner frame border top', 'rgb(241, 172, 213)', await styleOf(page, 'inner', 'borderTopColor'));

  // 5. Runtime switch through useTheme().setTheme.
  await page.evaluate(() => window.__themeTest.setBlue('blackAndWhite'));
  await page.waitForFunction(
    () => document.querySelector('[data-testid="hook"]').dataset.name === 'blackAndWhite'
  );
  check('hook reports the switched theme', 'blackAndWhite', await textOf(page, 'hook', 'name'));
  check('switched frame background', 'rgb(255, 255, 255)', await styleOf(page, 'blue', 'backgroundColor'));
  check('hook reports the switched material', '#ffffff', await textOf(page, 'hook', 'material'));
  check('plain frame unchanged after switch', 'rgb(198, 198, 198)', await styleOf(page, 'plain', 'backgroundColor'));
  check('custom frame unchanged after switch', 'rgb(1, 2, 3)', await styleOf(page, 'custom', 'backgroundColor'));

  // 6. Removing the inner scope restores what the outer scope provides.
  await page.evaluate(() => window.__themeTest.setInner(false));
  await page.waitForFunction(() => !document.querySelector('[data-theme="candy"]'));
  check('inner scope removed', '0', await page.evaluate(() => String(document.querySelectorAll('[data-theme="candy"]').length)));
  check('inner frame restored to outer theme', 'rgb(198, 198, 198)', await styleOf(page, 'inner', 'backgroundColor'));

  // 7. The provider never writes the document element.
  check(
    'document element carries no data-theme',
    'false',
    await page.evaluate(() => String(document.documentElement.hasAttribute('data-theme')))
  );
}

let serverHandle;
let browser;
let failed = false;
try {
  await build();
  serverHandle = await startServer();
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(serverHandle.url, { waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(window.__themeTest));
  await run(page);
  console.log(`\n${passed.length} assertions passed.`);
} catch (error) {
  if (error instanceof AssertionFailure) {
    console.error(`FAIL ${error.label}\n  expected: ${error.expected}\n  actual:   ${error.actual}`);
  } else {
    console.error(error);
  }
  failed = true;
} finally {
  if (browser) await browser.close();
  if (serverHandle) await new Promise((resolve) => serverHandle.server.close(resolve));
}

if (failed) process.exit(1);
