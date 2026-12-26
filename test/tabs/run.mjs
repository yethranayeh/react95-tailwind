// TabFrame layout check: builds the fixture, serves it from one origin, and runs
// the same layout assertions in Chromium and Firefox. Separate from test/visual,
// which is a pixel comparison against react95@4.0.0.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { chromium, firefox } from 'playwright';

const tabsRoot = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const outDir = path.join(tabsRoot, '.out');
const config = path.join(tabsRoot, 'fixture', 'vite.config.mjs');

const HOST = '127.0.0.1';
const PORT = 5190;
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

const rectInfo = (page, testId) =>
  page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`);
    if (!el) throw new Error(`no element with data-testid="${id}"`);
    const r = el.getBoundingClientRect();
    return {
      top: r.top,
      bottom: r.bottom,
      left: r.left,
      right: r.right,
      width: r.width,
      height: r.height,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    };
  }, testId);

const bodyInfo = (page, testId) =>
  page.evaluate((id) => {
    const frame = document.querySelector(`[data-testid="${id}"]`);
    if (!frame) throw new Error(`no element with data-testid="${id}"`);
    const inner = frame.firstElementChild;
    const rectOf = (el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
    };
    const cs = getComputedStyle(inner);
    const frameCs = getComputedStyle(frame);
    return {
      frame: rectOf(frame),
      frameBackground: frameCs.backgroundColor,
      frameBorderTop: frameCs.borderTopColor,
      trackCount: frame.querySelectorAll('.w95-scrollbar-track').length,
      inner: {
        rect: rectOf(inner),
        scrollHeight: inner.scrollHeight,
        clientHeight: inner.clientHeight,
        scrollWidth: inner.scrollWidth,
        clientWidth: inner.clientWidth,
        offsetWidth: inner.offsetWidth,
        paddingRight: cs.paddingRight,
        scrollbarWidth: cs.scrollbarWidth,
        scrollbarColor: cs.scrollbarColor,
        webkitScrollbarWidth: getComputedStyle(inner, '::-webkit-scrollbar').width,
        hasCustomScrollbar: inner.classList.contains('custom-scrollbar'),
        hasHiddenScrollbar: inner.classList.contains('w95-scrollbar-hidden'),
      },
    };
  }, testId);

const selectedTabRect = (page, tabsTestId) =>
  page.evaluate((id) => {
    const tabs = document.querySelector(`[data-testid="${id}"]`);
    const tab = tabs.querySelector('[role="tab"][aria-selected="true"]');
    if (!tab) throw new Error(`no selected tab inside data-testid="${id}"`);
    const r = tab.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
  }, tabsTestId);

const scrollInner = (page, bodyTestId) =>
  page.evaluate((id) => {
    const inner = document.querySelector(`[data-testid="${id}"]`).firstElementChild;
    inner.scrollTop = 100000;
    return {
      scrollTop: inner.scrollTop,
      max: inner.scrollHeight - inner.clientHeight,
    };
  }, bodyTestId);

const rgbAt = (png, x, y) => {
  const index = (png.width * y + x) * 4;
  return `rgb(${png.data[index]}, ${png.data[index + 1]}, ${png.data[index + 2]})`;
};

async function caseA(page, state) {
  const parent = await rectInfo(page, 'a-parent');
  const tabFrame = await rectInfo(page, 'a-frame');
  const tabs = await rectInfo(page, 'a-tabs');
  const body = await bodyInfo(page, 'a-body');

  check(state, 'a parent has no outer scroll', parent.scrollHeight, parent.clientHeight);
  checkNear(state, 'a tab frame fills parent height', parent.height, tabFrame.height, 0.5);
  checkNear(state, 'a tab frame starts at parent top', parent.top, tabFrame.top, 0.5);
  checkTrue(state, 'a tabs sit at tab frame top', Math.abs(tabs.top - tabFrame.top) <= 1, `tabs.top=${tabs.top} tab frame.top=${tabFrame.top}`);
  checkNear(state, 'a body frame bottom aligns tab frame bottom', tabFrame.bottom, body.frame.bottom, 0.5);
  check(state, 'a inner has no overflow', body.inner.scrollHeight, body.inner.clientHeight);
}

async function caseB(page, state, kind) {
  const parent = await rectInfo(page, `b-${kind}-parent`);
  const before = await bodyInfo(page, `b-${kind}-body`);
  const tabsBefore = await rectInfo(page, `b-${kind}-tabs`);

  check(state, `b ${kind} parent has no outer scroll`, parent.scrollHeight, parent.clientHeight);
  checkTrue(
    state,
    `b ${kind} inner overflows`,
    before.inner.scrollHeight > before.inner.clientHeight,
    `scrollHeight=${before.inner.scrollHeight} clientHeight=${before.inner.clientHeight}`
  );

  const scrolled = await scrollInner(page, `b-${kind}-body`);
  checkTrue(
    state,
    `b ${kind} inner scrolls to max`,
    scrolled.scrollTop > 0 && Math.abs(scrolled.scrollTop - scrolled.max) <= 1,
    `scrollTop=${scrolled.scrollTop} max=${scrolled.max}`
  );

  const after = await bodyInfo(page, `b-${kind}-body`);
  const tabsAfter = await rectInfo(page, `b-${kind}-tabs`);
  checkNear(state, `b ${kind} frame top unchanged after scroll`, before.frame.top, after.frame.top, 0.01);
  checkNear(state, `b ${kind} frame height unchanged after scroll`, before.frame.height, after.frame.height, 0.01);
  checkNear(state, `b ${kind} tabs top unchanged after scroll`, tabsBefore.top, tabsAfter.top, 0.01);

  // macOS (the local dev machine) uses overlay scrollbars, which occupy no
  // layout width and are not painted in headless screenshots; Linux CI uses
  // classic scrollbars where the width is measurable. Assert the layout width
  // whenever the platform reserves one, and always assert the styled bar.
  const barWidth = before.inner.offsetWidth - before.inner.clientWidth;
  const overlay = barWidth === 0;

  if (kind === 'native') {
    if (state.name === 'Firefox') {
      check(state, 'b native Firefox keeps custom-scrollbar', before.inner.hasCustomScrollbar, true);
      checkTrue(state, 'b native Firefox sets scrollbar-colour', !before.inner.scrollbarColor.includes('auto'), `scrollbar-color=${before.inner.scrollbarColor}`);
    } else {
      check(state, 'b native Chromium keeps custom-scrollbar', before.inner.hasCustomScrollbar, true);
      check(state, 'b native Chromium styles a 26px scrollbar', before.inner.webkitScrollbarWidth, '26px');
    }
    if (overlay) {
      checkTrue(state, 'b native shows a scrollbar (overlay scrollbars)', !before.inner.hasHiddenScrollbar && before.inner.hasCustomScrollbar, `bar width 0: ${state.name} overlay scrollbars are not laid out in headless on this platform`);
    } else {
      checkTrue(state, 'b native shows a scrollbar', barWidth > 0, `offsetWidth-clientWidth=${barWidth}`);
    }
    return;
  }

  if (state.name === 'Firefox') {
    checkTrue(state, 'b drawn Firefox has a drawn track', before.trackCount > 0, `tracks=${before.trackCount}`);
    check(state, 'b drawn Firefox inner is scrollbar-hidden', before.inner.hasHiddenScrollbar, true);
    check(state, 'b drawn Firefox reserves 42px padding-right', before.inner.paddingRight, '42px');
  } else {
    check(state, 'b drawn Chromium has no drawn track', before.trackCount, 0);
    check(state, 'b drawn Chromium inner keeps custom-scrollbar', before.inner.hasCustomScrollbar, true);
    check(state, 'b drawn Chromium styles a 26px scrollbar', before.inner.webkitScrollbarWidth, '26px');
    if (overlay) {
      checkTrue(state, 'b drawn Chromium shows a styled native bar (overlay)', before.inner.hasCustomScrollbar && !before.inner.hasHiddenScrollbar, 'bar width 0: Chromium overlay scrollbars are not laid out in headless on this platform');
    } else {
      checkTrue(state, 'b drawn Chromium shows 26px styled native bar', barWidth >= 20, `offsetWidth-clientWidth=${barWidth}`);
    }
  }
}

async function caseC(page, state) {
  for (const kind of ['short', 'tall']) {
    const body = await bodyInfo(page, `c-${kind}-body`);
    const standalone = await rectInfo(page, `c-${kind}-standalone`);
    const wrap = await rectInfo(page, `c-${kind}-wrap`);

    checkNear(state, `c ${kind} frame height matches standalone`, standalone.height, body.frame.height, 1);
    check(state, `c ${kind} inner has no overflow`, body.inner.scrollHeight, body.inner.clientHeight);

    if (kind === 'short') {
      checkTrue(state, 'c short body is content-sized', body.frame.height < 100, `height=${body.frame.height}`);
    } else {
      checkTrue(state, 'c tall body expands', body.frame.height > 300, `height=${body.frame.height}`);
      checkTrue(state, 'c tall parent grows with content', wrap.height > 300, `wrap height=${wrap.height}`);
    }
  }
}

async function caseD(page, state) {
  const body = await bodyInfo(page, 'd-body');
  const selected = await selectedTabRect(page, 'd-tabs');

  checkTrue(
    state,
    'd selected tab overlaps frame',
    selected.bottom > body.frame.top,
    `tab bottom=${selected.bottom} frame top=${body.frame.top}`
  );
  checkTrue(
    state,
    'd frame background differs from top border',
    body.frameBackground !== body.frameBorderTop,
    `${body.frameBackground} vs ${body.frameBorderTop}`
  );

  const shot = PNG.sync.read(await page.locator('[data-testid="d-body"]').screenshot());
  const underX = Math.round((selected.left + selected.right) / 2 - body.frame.left);
  const rightX = Math.round(body.frame.width - 20);
  const y = 1;

  check(state, 'd pixel under selected tab is frame material', body.frameBackground, rgbAt(shot, underX, y));
  check(state, 'd pixel right of tabs is frame top border', body.frameBorderTop, rgbAt(shot, rightX, y));
}

async function run(page, state) {
  await caseA(page, state);
  await caseB(page, state, 'native');
  await caseB(page, state, 'drawn');
  await caseC(page, state);
  await caseD(page, state);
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
      await page.waitForFunction(() => Boolean(window.__tabsReady));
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
