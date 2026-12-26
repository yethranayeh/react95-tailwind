// Flex / VisuallyHidden / spacing-tokens layout check: builds the fixture,
// serves it from one origin, and runs the same layout assertions in Chromium
// and Firefox. Separate from test/visual (pixel comparison) and test/tabs.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';

const layoutRoot = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const outDir = path.join(layoutRoot, '.out');
const config = path.join(layoutRoot, 'fixture', 'vite.config.mjs');

const HOST = '127.0.0.1';
const PORT = 5191;
const VIEWPORT = { width: 900, height: 1200 };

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

function fail(state, label, expected, actual) {
  throw new AssertionFailure(`${state.name} ${label}`, expected, actual);
}

function check(state, label, expected, actual) {
  if (!Object.is(expected, actual)) fail(state, label, expected, actual);
  state.passed.push(label);
  console.log(`PASS ${state.name} ${label}: ${actual}`);
}

function checkNear(state, label, expected, actual, tolerance = 0.5) {
  if (Math.abs(expected - actual) > tolerance) {
    fail(state, label, expected, actual);
  }
  state.passed.push(label);
  console.log(`PASS ${state.name} ${label}: ${actual} (within ${tolerance} of ${expected})`);
}

function checkTrue(state, label, condition, detail) {
  check(state, label, true, Boolean(condition));
  if (detail !== undefined) console.log(`  ${detail}`);
}

function checkOneOf(state, label, allowed, actual) {
  if (!allowed.includes(actual)) fail(state, label, allowed.join(' | '), actual);
  state.passed.push(label);
  console.log(`PASS ${state.name} ${label}: ${actual}`);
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

function pageDocument(stylesheetHrefs) {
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
  const document = pageDocument(await stylesheets());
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

const boxOf = (page, testId) =>
  page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`);
    if (!el) throw new Error(`no element with data-testid="${id}"`);
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      top: r.top,
      bottom: r.bottom,
      left: r.left,
      right: r.right,
      width: r.width,
      height: r.height,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      paddingTop: parseFloat(cs.paddingTop),
      paddingRight: parseFloat(cs.paddingRight),
      paddingBottom: parseFloat(cs.paddingBottom),
      paddingLeft: parseFloat(cs.paddingLeft),
      borderTop: parseFloat(cs.borderTopWidth),
      borderRight: parseFloat(cs.borderRightWidth),
      borderBottom: parseFloat(cs.borderBottomWidth),
      borderLeft: parseFloat(cs.borderLeftWidth),
    };
  }, testId);

const computedOf = (page, testId, props) =>
  page.evaluate(
    ({ id, props: names }) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      if (!el) throw new Error(`no element with data-testid="${id}"`);
      const cs = getComputedStyle(el);
      const out = {
        tagName: el.tagName,
        text: el.textContent,
        asAttr: el.getAttribute('as'),
      };
      for (const name of names) out[name] = cs[name];
      return out;
    },
    { id: testId, props }
  );

const contentLeft = (b) => b.left + b.borderLeft + b.paddingLeft;
const contentRight = (b) => b.right - b.borderRight - b.paddingRight;
const contentTop = (b) => b.top + b.borderTop + b.paddingTop;
const contentBottom = (b) => b.bottom - b.borderBottom - b.paddingBottom;

async function caseSpacing(page, state) {
  const tokens = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    const names = [
      '--space-4',
      '--space-8',
      '--space-12',
      '--space-16',
      '--space-20',
      '--space-24',
    ];
    const out = {};
    for (const name of names) out[name] = cs.getPropertyValue(name).trim();
    return out;
  });

  const expected = {
    '--space-4': '4px',
    '--space-8': '8px',
    '--space-12': '12px',
    '--space-16': '16px',
    '--space-20': '20px',
    '--space-24': '24px',
  };
  for (const [name, value] of Object.entries(expected)) {
    check(state, `spacing token ${name}`, value, tokens[name]);
  }

  const probe = await computedOf(page, 'space-probe', ['paddingTop']);
  check(state, 'spacing token usable from CSS padding: var(--space-12)', '12px', probe.paddingTop);
}

async function caseGapPadding(page, state) {
  const parent = await boxOf(page, 'gap-parent');
  const row = await boxOf(page, 'gap-row');
  const c1 = await boxOf(page, 'gap-c1');
  const c2 = await boxOf(page, 'gap-c2');
  const c3 = await boxOf(page, 'gap-c3');
  const rowStyle = await computedOf(page, 'gap-row', ['gap', 'rowGap', 'columnGap']);

  checkNear(state, 'gap row first child left is container left + 12', parent.left + 12, c1.left, 0.5);
  checkNear(state, 'gap row first child top is container top + 12', parent.top + 12, c1.top, 0.5);
  checkNear(state, 'gap row gap between child 1 and 2', 8, c2.left - c1.right, 0.5);
  checkNear(state, 'gap row gap between child 2 and 3', 8, c3.left - c2.right, 0.5);
  check(state, 'gap row computed gap', '8px', rowStyle.gap);
  check(state, 'gap row computed rowGap', '8px', rowStyle.rowGap);
  check(state, 'gap row computed columnGap', '8px', rowStyle.columnGap);
  checkNear(state, 'gap row stays at container left', parent.left, row.left, 0.5);

  const pad = await boxOf(page, 'pad-multi');
  const padChild = await boxOf(page, 'pad-multi-child');
  checkNear(state, 'multi-value padding top offset', 2, padChild.top - pad.top, 0.5);
  checkNear(state, 'multi-value padding right offset', 4, pad.right - padChild.right, 0.5);
  checkNear(state, 'multi-value padding bottom offset', 6, pad.bottom - padChild.bottom, 0.5);
  checkNear(state, 'multi-value padding left offset', 8, padChild.left - pad.left, 0.5);
}

async function caseDirectionWrap(page, state) {
  const col1 = await boxOf(page, 'col-c1');
  const col2 = await boxOf(page, 'col-c2');
  const colStyle = await computedOf(page, 'col-flex', ['flexDirection']);
  check(state, 'direction column computed flexDirection', 'column', colStyle.flexDirection);
  checkTrue(
    state,
    'direction column stacks second child below first',
    col2.top > col1.top && col2.top >= col1.bottom - 0.5,
    `c1.top=${col1.top} c1.bottom=${col1.bottom} c2.top=${col2.top}`
  );
  checkNear(state, 'direction column keeps children at the same left', col1.left, col2.left, 0.5);

  const w1 = await boxOf(page, 'wrap-c1');
  const w2 = await boxOf(page, 'wrap-c2');
  const w3 = await boxOf(page, 'wrap-c3');
  const wrapStyle = await computedOf(page, 'wrap-flex', ['flexWrap']);
  check(state, 'wrap computed flexWrap', 'wrap', wrapStyle.flexWrap);
  checkNear(state, 'wrap keeps first two children on the first line', w1.top, w2.top, 0.5);
  checkTrue(
    state,
    'wrap moves the third child to a second line',
    w3.top >= w2.bottom - 0.5 && w3.top > w1.top,
    `c2.bottom=${w2.bottom} c3.top=${w3.top}`
  );
}

async function caseJustifyAlign(page, state) {
  const between = await boxOf(page, 'between-flex');
  const b1 = await boxOf(page, 'between-c1');
  const b2 = await boxOf(page, 'between-c2');
  const betweenStyle = await computedOf(page, 'between-flex', ['justifyContent']);
  check(state, 'justify space-between computed justifyContent', 'space-between', betweenStyle.justifyContent);
  checkNear(
    state,
    'justify space-between first child at content left',
    contentLeft(between),
    b1.left,
    0.5
  );
  checkNear(
    state,
    'justify space-between last child right at content right',
    contentRight(between),
    b2.right,
    0.5
  );

  const center = await boxOf(page, 'center-flex');
  const centerChild = await boxOf(page, 'center-child');
  const centerStyle = await computedOf(page, 'center-flex', ['alignItems']);
  check(state, 'align center computed alignItems', 'center', centerStyle.alignItems);
  const childCenter = (centerChild.top + centerChild.bottom) / 2;
  const containerCenter = (contentTop(center) + contentBottom(center)) / 2;
  checkNear(
    state,
    'align center child vertical centre at container content centre',
    containerCenter,
    childCenter,
    0.5
  );

  const stretch = await boxOf(page, 'stretch-flex');
  const stretchChild = await boxOf(page, 'stretch-child');
  const stretchStyle = await computedOf(page, 'stretch-flex', ['alignItems']);
  check(state, 'align stretch computed alignItems', 'stretch', stretchStyle.alignItems);
  checkNear(
    state,
    'align stretch child fills container content height',
    contentBottom(stretch) - contentTop(stretch),
    stretchChild.height,
    0.5
  );

  const cb = await boxOf(page, 'content-between-flex');
  const cb1 = await boxOf(page, 'cb-c1');
  const cb3 = await boxOf(page, 'cb-c3');
  const cbStyle = await computedOf(page, 'content-between-flex', ['alignContent']);
  check(
    state,
    'alignContent space-between computed alignContent',
    'space-between',
    cbStyle.alignContent
  );
  checkTrue(
    state,
    'alignContent space-between has a forced second line',
    cb3.top > cb1.top + 20,
    `c1.top=${cb1.top} c3.top=${cb3.top}`
  );
  checkNear(
    state,
    'alignContent space-between first line at content top',
    contentTop(cb),
    cb1.top,
    0.5
  );
  checkNear(
    state,
    'alignContent space-between last line bottom at content bottom',
    contentBottom(cb),
    cb3.bottom,
    0.5
  );
}

async function caseGrow(page, state) {
  const row = await boxOf(page, 'grow-row');
  const sibling = await boxOf(page, 'grow-sibling');
  const item = await boxOf(page, 'grow-item');
  const itemStyle = await computedOf(page, 'grow-item', [
    'flexGrow',
    'flexShrink',
    'flexBasis',
    'minWidth',
    'minHeight',
  ]);

  checkNear(state, 'grow row sibling keeps its 100px width', 100, sibling.width, 0.5);
  checkNear(state, 'grow row item takes the 200px free space', 200, item.width, 0.5);
  check(state, 'grow row computed flexGrow', '1', itemStyle.flexGrow);
  check(state, 'grow row computed flexShrink', '1', itemStyle.flexShrink);
  // Tailwind v4 flex-1 is `flex: 1 1 0%`; browsers resolve the percentage basis
  // to 0% (or 0px) in getComputedStyle. Both mean a zero flex-basis.
  checkOneOf(state, 'grow row computed flexBasis is zero', ['0px', '0%'], itemStyle.flexBasis);
  check(state, 'grow row computed minWidth', '0px', itemStyle.minWidth);
  check(state, 'grow row computed minHeight', '0px', itemStyle.minHeight);
  checkTrue(
    state,
    'grow row item shrank below its content',
    item.scrollWidth > item.clientWidth,
    `item.scrollWidth=${item.scrollWidth} item.clientWidth=${item.clientWidth}`
  );
  checkTrue(
    state,
    'grow row container scrollWidth <= clientWidth',
    row.scrollWidth <= row.clientWidth,
    `scrollWidth=${row.scrollWidth} clientWidth=${row.clientWidth}`
  );
  checkTrue(
    state,
    'grow row item stays inside the container',
    item.right <= row.right + 0.5 && item.left >= row.left - 0.5,
    `item.left=${item.left} item.right=${item.right} row.left=${row.left} row.right=${row.right}`
  );

  const col = await boxOf(page, 'grow-col');
  const colSibling = await boxOf(page, 'grow-col-sibling');
  const colItem = await boxOf(page, 'grow-col-item');
  checkNear(state, 'grow column sibling keeps its 30px height', 30, colSibling.height, 0.5);
  checkNear(state, 'grow column item takes the 70px free space', 70, colItem.height, 0.5);
  checkTrue(
    state,
    'grow column item shrank below its content',
    colItem.scrollHeight > colItem.clientHeight,
    `item.scrollHeight=${colItem.scrollHeight} item.clientHeight=${colItem.clientHeight}`
  );
  checkTrue(
    state,
    'grow column container scrollHeight <= clientHeight',
    col.scrollHeight <= col.clientHeight,
    `scrollHeight=${col.scrollHeight} clientHeight=${col.clientHeight}`
  );
  checkTrue(
    state,
    'grow column item stays inside the container',
    colItem.bottom <= col.bottom + 0.5 && colItem.top >= col.top - 0.5,
    `item.top=${colItem.top} item.bottom=${colItem.bottom} col.top=${col.top} col.bottom=${col.bottom}`
  );
}

async function caseNested(page, state) {
  const outer = await computedOf(page, 'outer-flex', ['rowGap', 'columnGap']);
  const inner = await computedOf(page, 'nested', [
    'alignItems',
    'alignContent',
    'justifyContent',
    'flexDirection',
    'flexWrap',
    'rowGap',
    'columnGap',
  ]);

  check(state, 'nested outer has the 20px gap', '20px', outer.rowGap);
  // Chromium serialises the legacy `flex-start` computed value as `flow-start`
  // (the Box Alignment 3 equivalent); Firefox keeps `flex-start`.
  const flexStart = ['flex-start', 'flow-start'];
  checkOneOf(state, 'nested inner alignItems default', flexStart, inner.alignItems);
  checkOneOf(state, 'nested inner alignContent default', flexStart, inner.alignContent);
  checkOneOf(state, 'nested inner justifyContent default', flexStart, inner.justifyContent);
  check(state, 'nested inner flexDirection default', 'row', inner.flexDirection);
  check(state, 'nested inner flexWrap default', 'nowrap', inner.flexWrap);
  checkOneOf(state, 'nested inner rowGap is not the outer 20px', ['normal', '0px'], inner.rowGap);
  checkOneOf(state, 'nested inner columnGap is not the outer 20px', ['normal', '0px'], inner.columnGap);
}

async function caseAs(page, state) {
  const sectionStyle = await computedOf(page, 'as-section', ['display']);
  check(state, 'polymorphic as renders a SECTION', 'SECTION', sectionStyle.tagName);
  check(state, 'polymorphic as section is display flex', 'flex', sectionStyle.display);
  check(state, 'polymorphic as does not leak an as attribute', null, sectionStyle.asAttr);
}

async function caseVisuallyHidden(page, state) {
  const buttonCount = await page.getByRole('button', { name: 'Delete file' }).count();
  check(state, 'VisuallyHidden names its button Delete file', 1, buttonCount);

  const pHidden = await boxOf(page, 'vh-p-hidden');
  const pPlain = await boxOf(page, 'vh-p-plain');
  checkNear(
    state,
    'VisuallyHidden adds no visible paragraph height',
    pPlain.height,
    pHidden.height,
    0.5
  );

  const hidden = await boxOf(page, 'vh-inline');
  const hiddenStyle = await computedOf(page, 'vh-inline', [
    'position',
    'overflow',
    'clipPath',
  ]);
  checkNear(state, 'VisuallyHidden inline rect width is 1', 1, hidden.width, 0.01);
  checkNear(state, 'VisuallyHidden inline rect height is 1', 1, hidden.height, 0.01);
  check(state, 'VisuallyHidden inline position', 'absolute', hiddenStyle.position);
  check(state, 'VisuallyHidden inline overflow', 'hidden', hiddenStyle.overflow);
  const clipPath = hiddenStyle.clipPath.replace(/\s+/g, ' ').trim();
  checkOneOf(
    state,
    'VisuallyHidden inline clip-path',
    ['inset(50%)', 'inset(50% round 0px)'],
    clipPath
  );
  check(state, 'VisuallyHidden inline text is in the DOM', 'Hidden note', hiddenStyle.text);

  const capTable = await boxOf(page, 'vh-table-with-caption');
  const plainTable = await boxOf(page, 'vh-table-plain');
  const caption = await boxOf(page, 'vh-caption');
  const captionStyle = await computedOf(page, 'vh-caption', ['position']);

  checkNear(
    state,
    'VisuallyHidden caption leaves the table height unchanged',
    plainTable.height,
    capTable.height,
    0.5
  );
  check(state, 'VisuallyHidden caption renders a CAPTION', 'CAPTION', captionStyle.tagName);
  checkNear(state, 'VisuallyHidden caption rect width is 1', 1, caption.width, 0.01);
  checkNear(state, 'VisuallyHidden caption rect height is 1', 1, caption.height, 0.01);
  check(state, 'VisuallyHidden caption position', 'absolute', captionStyle.position);
  check(state, 'VisuallyHidden caption text is in the DOM', 'Quarterly sales', captionStyle.text);

  const tableCount = await page.getByRole('table', { name: 'Quarterly sales' }).count();
  check(state, 'VisuallyHidden caption names its table Quarterly sales', 1, tableCount);
}

async function run(page, state) {
  await caseSpacing(page, state);
  await caseGapPadding(page, state);
  await caseDirectionWrap(page, state);
  await caseJustifyAlign(page, state);
  await caseGrow(page, state);
  await caseNested(page, state);
  await caseAs(page, state);
  await caseVisuallyHidden(page, state);
}

let serverHandle;
let buildFailed = false;
let failed = false;
const results = [];

try {
  await build();
  serverHandle = await startServer();
} catch (error) {
  console.error(error);
  buildFailed = true;
  failed = true;
}

if (!buildFailed) {
  for (const [name, launcher] of [
    ['Chromium', chromium],
    ['Firefox', firefox],
  ]) {
    const state = { name, passed: [] };
    let browser;
    try {
      browser = await launcher.launch();
      const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await page.goto(serverHandle.url, { waitUntil: 'load' });
      await page.waitForFunction(() => Boolean(window.__layoutReady));
      await page.evaluate(() => document.fonts.ready);
      await run(page, state);
    } catch (error) {
      failed = true;
      if (error instanceof AssertionFailure) {
        console.error(`FAIL ${error.label}\n  expected: ${error.expected}\n  actual:   ${error.actual}`);
      } else {
        console.error(error);
      }
    } finally {
      if (browser) await browser.close();
    }
    results.push(state);
  }

  for (const state of results) {
    console.log(`${state.passed.length} assertions passed in ${state.name}`);
  }
  if (serverHandle) await new Promise((resolve) => serverHandle.server.close(resolve));
}

if (failed) process.exit(1);
