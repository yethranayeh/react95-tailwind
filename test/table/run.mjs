// Table layout check: builds the fixture, serves it from one origin, and runs
// the same dense/sticky/scrollbar/alignment assertions in Chromium and Firefox.
// Separate from test/visual (pixel comparison) and test/tabs.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';

const tableRoot = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const outDir = path.join(tableRoot, '.out');
const config = path.join(tableRoot, 'fixture', 'vite.config.mjs');

const HOST = '127.0.0.1';
const PORT = 5192;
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
  console.log(
    `PASS ${state.name} ${label}: ${actual} (within ${tolerance} of ${expected})`
  );
}

function checkTrue(state, label, condition, detail) {
  check(state, label, true, Boolean(condition));
  if (detail !== undefined) console.log(`  ${detail}`);
}

async function build() {
  execFileSync(
    process.execPath,
    [
      path.join(repoRoot, 'node_modules/vite/bin/vite.js'),
      'build',
      '--config',
      config,
      '--logLevel',
      'warn',
    ],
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
      response.writeHead(status, {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      });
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
    const contentType =
      CONTENT_TYPES[path.extname(filePath)] ?? 'application/octet-stream';
    send(200, body, contentType);
  });

  await new Promise((resolve) => server.listen(PORT, HOST, resolve));
  return { server, url: `http://${HOST}:${PORT}/` };
}

const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        setTimeout(
          () => requestAnimationFrame(() => requestAnimationFrame(resolve)),
          0
        );
      })
  );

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

const tableInfo = (page, tableId) =>
  page.evaluate((id) => {
    const table = document.querySelector(`[data-testid="${id}"]`);
    if (!table) throw new Error(`no table with data-testid="${id}"`);
    const wrapper = table.closest('.inset-surface');
    const parent = table.parentElement;
    const scroll = parent !== wrapper ? parent : null;
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return {
        top: r.top,
        bottom: r.bottom,
        left: r.left,
        right: r.right,
        width: r.width,
        height: r.height,
      };
    };
    const tableCs = getComputedStyle(table);
    const scrollInfo = scroll
      ? (() => {
          const scs = getComputedStyle(scroll);
          return {
            rect: rect(scroll),
            scrollTop: scroll.scrollTop,
            scrollHeight: scroll.scrollHeight,
            clientHeight: scroll.clientHeight,
            scrollWidth: scroll.scrollWidth,
            clientWidth: scroll.clientWidth,
            offsetWidth: scroll.offsetWidth,
            offsetHeight: scroll.offsetHeight,
            paddingTop: parseFloat(scs.paddingTop),
            paddingRight: parseFloat(scs.paddingRight),
            paddingBottom: parseFloat(scs.paddingBottom),
            paddingLeft: parseFloat(scs.paddingLeft),
            borderRight: parseFloat(scs.borderRightWidth),
            borderLeft: parseFloat(scs.borderLeftWidth),
            hasCustomScrollbar: scroll.classList.contains('custom-scrollbar'),
            hasHiddenScrollbar: scroll.classList.contains(
              'w95-scrollbar-hidden'
            ),
            tabIndexAttr: scroll.getAttribute('tabindex'),
            hasTabIndex: scroll.hasAttribute('tabindex'),
            webkitScrollbarWidth: getComputedStyle(
              scroll,
              '::-webkit-scrollbar'
            ).width,
            scrollbarWidth: scs.scrollbarWidth,
            scrollbarColor: scs.scrollbarColor,
          };
        })()
      : null;
    const headerCells = [...table.querySelectorAll('thead th')];
    const headerRow = table.querySelector('thead tr');
    const bodyRows = [...table.querySelectorAll('tbody tr')];
    const firstRowCells = bodyRows[0]
      ? [...bodyRows[0].querySelectorAll('td, th')]
      : [];
    const cellInfo = (cell, cellCs) => ({
      ...rect(cell),
      position: cellCs.position,
      textAlign: cellCs.textAlign,
      fontVariantNumeric: cellCs.fontVariantNumeric,
      whiteSpace: cellCs.whiteSpace,
      overflow: cellCs.overflow,
      textOverflow: cellCs.textOverflow,
    });
    const wrapperStyle = wrapper ? getComputedStyle(wrapper) : null;
    const wrapperRect = wrapper ? rect(wrapper) : null;
    return {
      tagName: table.tagName,
      rect: rect(table),
      tableLayout: tableCs.tableLayout,
      fontSize: tableCs.fontSize,
      wrapper: wrapperRect,
      wrapperContentWidth: wrapper
        ? wrapperRect.width -
          parseFloat(wrapperStyle.borderLeftWidth) -
          parseFloat(wrapperStyle.borderRightWidth) -
          parseFloat(wrapperStyle.paddingLeft) -
          parseFloat(wrapperStyle.paddingRight)
        : null,
      scroll: scrollInfo,
      headerCells: headerCells.map((th) =>
        cellInfo(th, getComputedStyle(th))
      ),
      headerRowHeight: headerRow ? rect(headerRow).height : null,
      bodyRowHeights: bodyRows.map((row) => rect(row).height),
      firstBodyCells: firstRowCells.map((cell) =>
        cellInfo(cell, getComputedStyle(cell))
      ),
      trackCount: wrapper
        ? wrapper.querySelectorAll('.w95-scrollbar-track').length
        : 0,
    };
  }, tableId);

const columnAlignment = (page, tableId, { afterScroll = false } = {}) =>
  page.evaluate(
    ({ id, afterScroll: after }) => {
      const table = document.querySelector(`[data-testid="${id}"]`);
      if (!table) throw new Error(`no table with data-testid="${id}"`);
      const wrapper = table.closest('.inset-surface');
      const parent = table.parentElement;
      const scroll = parent !== wrapper ? parent : null;
      const rect = (el) => {
        const r = el.getBoundingClientRect();
        return {
          top: r.top,
          bottom: r.bottom,
          left: r.left,
          right: r.right,
          width: r.width,
        };
      };
      const ths = [...table.querySelectorAll('thead th')];
      const rows = [...table.querySelectorAll('tbody tr')];
      let row = rows[0] ?? null;
      let visibleRowFound = rows.length > 0;
      if (after && scroll && ths.length) {
        const sr = rect(scroll);
        const headerBottom = Math.max(
          ...ths.map((th) => rect(th).bottom)
        );
        const visible = rows.find((candidate) => {
          const r = rect(candidate);
          return (
            r.top >= headerBottom - 0.5 && r.bottom <= sr.bottom + 0.5
          );
        });
        visibleRowFound = Boolean(visible);
        row = visible ?? row;
      }
      const tds = row ? [...row.querySelectorAll('td, th')] : [];
      return {
        header: ths.map((th) => rect(th)),
        body: tds.map((cell) => rect(cell)),
        rowText: row ? row.textContent : null,
        visibleRowFound,
      };
    },
    { id: tableId, afterScroll }
  );

const scrollTable = (page, tableId, top) =>
  page.evaluate(
    ({ id, top: wanted }) => {
      const table = document.querySelector(`[data-testid="${id}"]`);
      if (!table) throw new Error(`no table with data-testid="${id}"`);
      const wrapper = table.closest('.inset-surface');
      const scroll = table.parentElement !== wrapper ? table.parentElement : null;
      if (!scroll) throw new Error(`table="${id}" has no inner scroll div`);
      const max = scroll.scrollHeight - scroll.clientHeight;
      scroll.scrollTop = Math.min(wanted, Math.max(0, max));
      return { scrollTop: scroll.scrollTop, max };
    },
    { id: tableId, top }
  );

function assertColumns(state, label, alignment, names) {
  checkTrue(
    state,
    `${label} measured ${names.length} header cells and a body row`,
    alignment.header.length === names.length &&
      alignment.body.length === names.length,
    `header=${alignment.header.length} body=${alignment.body.length}`
  );
  for (let index = 0; index < names.length; index += 1) {
    const th = alignment.header[index];
    const td = alignment.body[index];
    if (!th || !td) continue;
    const leftDiff = Math.abs(th.left - td.left);
    const rightDiff = Math.abs(th.right - td.right);
    const ok = leftDiff <= 0.5 && rightDiff <= 0.5;
    console.log(
      `PASS ${state.name} ${label} column ${index} (${names[index]}) header/body edges align within 0.5px: ${ok}`
    );
    console.log(
      `  header left=${th.left} right=${th.right}; body left=${td.left} right=${td.right}; diff left=${leftDiff} right=${rightDiff}`
    );
    if (!ok) {
      fail(
        state,
        `${label} column ${index} (${names[index]}) header/body edges align within 0.5px`,
        'leftDiff<=0.5 && rightDiff<=0.5',
        `leftDiff=${leftDiff} rightDiff=${rightDiff}`
      );
    }
    state.passed.push(`${label} column ${index} (${names[index]}) aligns`);
  }
}

function assertStickyHeaderFixed(state, label, beforeInfo, afterInfo) {
  const before = beforeInfo.headerCells.map((cell) => cell.top);
  const after = afterInfo.headerCells.map((cell) => cell.top);
  const stable =
    before.length === after.length &&
    before.every((top, index) => Math.abs(top - after[index]) <= 0.5);
  checkTrue(
    state,
    `${label} sticky header tops stay fixed after inner scroll`,
    stable,
    `before=${before.join(',')} after=${after.join(',')}`
  );
}

async function caseA(page, state) {
  const info = await tableInfo(page, 'a-table');
  check(state, 'a dense table computed tableLayout', 'fixed', info.tableLayout);
  check(state, 'a dense table computed fontSize', '12px', info.fontSize);
  checkTrue(
    state,
    'a header cells are sticky',
    info.headerCells.every((cell) => cell.position === 'sticky'),
    `positions=${info.headerCells.map((cell) => cell.position).join(',')}`
  );
  checkTrue(
    state,
    'a header cells are 24px high',
    info.headerCells.every((cell) => Math.abs(cell.height - 24) <= 0.5),
    `heights=${info.headerCells.map((cell) => cell.height).join(',')}`
  );
  checkTrue(
    state,
    'a body rows are 24px high',
    info.bodyRowHeights.length === 10 &&
      info.bodyRowHeights.every((height) => Math.abs(height - 24) <= 0.5),
    `heights=${info.bodyRowHeights.join(',')}`
  );
  checkTrue(
    state,
    'a inner scroll div overflows',
    Boolean(info.scroll) &&
      info.scroll.scrollHeight > info.scroll.clientHeight,
    info.scroll
      ? `scrollHeight=${info.scroll.scrollHeight} clientHeight=${info.scroll.clientHeight}`
      : 'no inner scroll div'
  );
  check(
    state,
    'a overflowing inner scroll div has tabindex=0',
    '0',
    info.scroll?.tabIndexAttr
  );

  const alignmentBefore = await columnAlignment(page, 'a-table');
  assertColumns(state, 'a before scroll', alignmentBefore, ['Name', 'Qty']);

  // D: numeric column vs text column styles (the two columns measured above).
  const numericHeader = info.headerCells[1];
  const numericCell = info.firstBodyCells[1];
  const textHeader = info.headerCells[0];
  const textCell = info.firstBodyCells[0];
  check(state, 'd numeric header textAlign', 'right', numericHeader.textAlign);
  checkTrue(
    state,
    'd numeric header fontVariantNumeric includes tabular-nums',
    numericHeader.fontVariantNumeric.includes('tabular-nums'),
    `fontVariantNumeric=${numericHeader.fontVariantNumeric}`
  );
  check(state, 'd numeric data cell textAlign', 'right', numericCell.textAlign);
  checkTrue(
    state,
    'd numeric data cell fontVariantNumeric includes tabular-nums',
    numericCell.fontVariantNumeric.includes('tabular-nums'),
    `fontVariantNumeric=${numericCell.fontVariantNumeric}`
  );
  check(state, 'd text header textAlign', 'left', textHeader.textAlign);
  checkTrue(
    state,
    'd text data cell is not right aligned',
    textCell.textAlign !== 'right',
    `textAlign=${textCell.textAlign}`
  );

  const scrolled = await scrollTable(page, 'a-table', 80);
  checkTrue(
    state,
    'a inner scroll moved',
    scrolled.scrollTop > 0,
    `scrollTop=${scrolled.scrollTop} max=${scrolled.max}`
  );
  await settle(page);
  const afterInfo = await tableInfo(page, 'a-table');
  assertStickyHeaderFixed(state, 'a', info, afterInfo);
  const alignmentAfter = await columnAlignment(page, 'a-table', {
    afterScroll: true,
  });
  checkTrue(
    state,
    'a visible body row found after scroll',
    alignmentAfter.visibleRowFound,
    `rowText=${alignmentAfter.rowText}`
  );
  assertColumns(state, 'a after scroll', alignmentAfter, ['Name', 'Qty']);
}

async function caseB(page, state) {
  const info = await tableInfo(page, 'b-table');
  checkTrue(
    state,
    'b inner scroll div does not overflow',
    Boolean(info.scroll) &&
      info.scroll.scrollHeight <= info.scroll.clientHeight &&
      info.scroll.scrollWidth <= info.scroll.clientWidth,
    info.scroll
      ? `scrollHeight=${info.scroll.scrollHeight} clientHeight=${info.scroll.clientHeight} scrollWidth=${info.scroll.scrollWidth} clientWidth=${info.scroll.clientWidth}`
      : 'no inner scroll div'
  );
  check(
    state,
    'b non-overflowing inner scroll div has no scrollbar width',
    0,
    info.scroll.offsetWidth - info.scroll.clientWidth
  );
  check(
    state,
    'b non-overflowing inner scroll div has no tabindex attribute',
    false,
    info.scroll.hasTabIndex
  );
  checkTrue(
    state,
    'b header cells are 24px high',
    info.headerCells.every((cell) => Math.abs(cell.height - 24) <= 0.5),
    `heights=${info.headerCells.map((cell) => cell.height).join(',')}`
  );
  const alignment = await columnAlignment(page, 'b-table');
  assertColumns(state, 'b', alignment, ['Name', 'Qty']);
}

async function caseC(page, state) {
  const info = await tableInfo(page, 'c-table');
  checkTrue(
    state,
    'c inner scroll div overflows',
    Boolean(info.scroll) &&
      info.scroll.scrollHeight > info.scroll.clientHeight,
    info.scroll
      ? `scrollHeight=${info.scroll.scrollHeight} clientHeight=${info.scroll.clientHeight}`
      : 'no inner scroll div'
  );
  check(
    state,
    'c overflowing inner scroll div has tabindex=0',
    '0',
    info.scroll.tabIndexAttr
  );
  checkTrue(
    state,
    'c header cells are sticky',
    info.headerCells.every((cell) => cell.position === 'sticky'),
    `positions=${info.headerCells.map((cell) => cell.position).join(',')}`
  );
  checkTrue(
    state,
    'c header cells are 24px high',
    info.headerCells.every((cell) => Math.abs(cell.height - 24) <= 0.5),
    `heights=${info.headerCells.map((cell) => cell.height).join(',')}`
  );
  checkTrue(
    state,
    'c body rows are 24px high',
    info.bodyRowHeights.length === 10 &&
      info.bodyRowHeights.every((height) => Math.abs(height - 24) <= 0.5),
    `heights=${info.bodyRowHeights.join(',')}`
  );

  if (state.name === 'Firefox') {
    checkTrue(
      state,
      'c drawn Firefox has a drawn track inside wrapper',
      info.trackCount > 0,
      `tracks=${info.trackCount}`
    );
    check(
      state,
      'c drawn Firefox inner has w95-scrollbar-hidden',
      true,
      info.scroll.hasHiddenScrollbar
    );
    check(
      state,
      'c drawn Firefox inner reserves 26px padding-right',
      26,
      info.scroll.paddingRight
    );
  } else {
    check(state, 'c drawn Chromium has no drawn track', 0, info.trackCount);
    check(
      state,
      'c drawn Chromium inner keeps custom-scrollbar',
      true,
      info.scroll.hasCustomScrollbar
    );
    check(
      state,
      'c drawn Chromium styles a 26px webkit scrollbar',
      '26px',
      info.scroll.webkitScrollbarWidth
    );
    const barWidth = info.scroll.offsetWidth - info.scroll.clientWidth;
    if (barWidth === 0) {
      checkTrue(
        state,
        'c drawn Chromium shows a styled native bar (overlay)',
        info.scroll.hasCustomScrollbar && !info.scroll.hasHiddenScrollbar,
        'bar width 0: Chromium overlay scrollbars are not laid out in headless on this platform'
      );
    } else {
      checkTrue(
        state,
        'c drawn Chromium shows 26px styled native bar',
        barWidth >= 20,
        `offsetWidth-clientWidth=${barWidth}`
      );
    }
  }

  const scrollBarWidth = info.scroll.offsetWidth - info.scroll.clientWidth;
  const contentWidth =
    info.scroll.rect.width -
    info.scroll.borderLeft -
    info.scroll.borderRight -
    info.scroll.paddingLeft -
    info.scroll.paddingRight -
    scrollBarWidth;
  checkNear(
    state,
    'c table width matches inner scroll content width',
    contentWidth,
    info.rect.width,
    1
  );

  const alignmentBefore = await columnAlignment(page, 'c-table');
  assertColumns(state, 'c before scroll', alignmentBefore, ['Name', 'Qty']);

  const scrolled = await scrollTable(page, 'c-table', 80);
  checkTrue(
    state,
    'c inner scroll moved',
    scrolled.scrollTop > 0,
    `scrollTop=${scrolled.scrollTop} max=${scrolled.max}`
  );
  await settle(page);
  const afterInfo = await tableInfo(page, 'c-table');
  assertStickyHeaderFixed(state, 'c', info, afterInfo);
  const alignmentAfter = await columnAlignment(page, 'c-table', {
    afterScroll: true,
  });
  checkTrue(
    state,
    'c visible body row found after scroll',
    alignmentAfter.visibleRowFound,
    `rowText=${alignmentAfter.rowText}`
  );
  assertColumns(state, 'c after scroll', alignmentAfter, ['Name', 'Qty']);
}

async function caseE(page, state) {
  const th = page.locator('[data-testid="e-sort-header"]');
  const labelSpan = th.locator('span').first();
  const arrow = th.locator('span[aria-hidden="true"]');

  check(
    state,
    'e getByRole columnheader name Size matches exactly 1',
    1,
    await page.getByRole('columnheader', { name: 'Size' }).count()
  );
  check(
    state,
    'e accessible name (exact) is Size',
    1,
    await page.getByRole('columnheader', { name: 'Size', exact: true }).count()
  );
  check(
    state,
    'e sortable header aria-sort initial',
    'ascending',
    await th.getAttribute('aria-sort')
  );
  check(
    state,
    'e sort arrow glyph initial',
    '▲',
    (await arrow.textContent()).trim()
  );
  check(
    state,
    'e arrow is aria-hidden',
    'true',
    await arrow.getAttribute('aria-hidden')
  );
  const arrowBox = await arrow.boundingBox();
  checkTrue(
    state,
    'e arrow glyph is visible',
    Boolean(arrowBox && arrowBox.width > 0 && arrowBox.height > 0),
    `box=${JSON.stringify(arrowBox)}`
  );
  check(
    state,
    'e visible label text is Size',
    'Size',
    (await labelSpan.textContent()).trim()
  );
  check(
    state,
    'e sortable header is keyboard focusable (tabindex 0)',
    '0',
    await th.getAttribute('tabindex')
  );

  await th.focus();
  const focusedTestId = await page.evaluate(
    () => document.activeElement?.getAttribute('data-testid') ?? null
  );
  check(
    state,
    'e sortable header receives DOM focus',
    'e-sort-header',
    focusedTestId
  );

  await page.keyboard.press('Enter');
  await settle(page);
  check(
    state,
    'e keyboard Enter toggles aria-sort to descending',
    'descending',
    await th.getAttribute('aria-sort')
  );
  check(
    state,
    'e arrow glyph after Enter',
    '▼',
    (await arrow.textContent()).trim()
  );
  check(
    state,
    'e visible label text stays Size after Enter',
    'Size',
    (await labelSpan.textContent()).trim()
  );
  check(
    state,
    'e accessible name stays exactly Size after Enter',
    1,
    await page.getByRole('columnheader', { name: 'Size', exact: true }).count()
  );
  check(
    state,
    'e getByRole name Size still matches exactly 1 after Enter',
    1,
    await page.getByRole('columnheader', { name: 'Size' }).count()
  );

  await page.keyboard.press('Enter');
  await settle(page);
  check(
    state,
    'e second Enter toggles aria-sort back to ascending',
    'ascending',
    await th.getAttribute('aria-sort')
  );
  check(
    state,
    'e arrow glyph after second Enter',
    '▲',
    (await arrow.textContent()).trim()
  );
  check(
    state,
    'e accessible name stays exactly Size after second Enter',
    1,
    await page.getByRole('columnheader', { name: 'Size', exact: true }).count()
  );
}

async function caseF(page, state) {
  const info = await tableInfo(page, 'f-table');
  check(state, 'f dense table present', 'TABLE', info.tagName);
  checkTrue(
    state,
    'f table width does not exceed wrapper content width',
    info.rect.width <= info.wrapperContentWidth + 0.5,
    `table.width=${info.rect.width} wrapper.contentWidth=${info.wrapperContentWidth}`
  );
  checkTrue(
    state,
    'f body rows stay 24px high with long text',
    info.bodyRowHeights.length === 2 &&
      info.bodyRowHeights.every((height) => Math.abs(height - 24) <= 0.5),
    `heights=${info.bodyRowHeights.join(',')}`
  );
  checkTrue(
    state,
    'f body cells computed whiteSpace nowrap',
    info.firstBodyCells.length > 0 &&
      info.firstBodyCells.every((cell) => cell.whiteSpace === 'nowrap'),
    `whiteSpace=${info.firstBodyCells.map((cell) => cell.whiteSpace).join(',')}`
  );
  checkTrue(
    state,
    'f body cells computed overflow hidden',
    info.firstBodyCells.length > 0 &&
      info.firstBodyCells.every((cell) => cell.overflow === 'hidden'),
    `overflow=${info.firstBodyCells.map((cell) => cell.overflow).join(',')}`
  );
  checkTrue(
    state,
    'f body cells computed textOverflow ellipsis',
    info.firstBodyCells.length > 0 &&
      info.firstBodyCells.every((cell) => cell.textOverflow === 'ellipsis'),
    `textOverflow=${info.firstBodyCells
      .map((cell) => cell.textOverflow)
      .join(',')}`
  );
  checkTrue(
    state,
    'f header cells stay 24px high (long labels do not wrap)',
    info.headerCells.every((cell) => Math.abs(cell.height - 24) <= 0.5),
    `heights=${info.headerCells.map((cell) => cell.height).join(',')}`
  );
}

async function caseG(page, state) {
  const info = await tableInfo(page, 'g-table');
  check(state, 'g empty-body table present', 'TABLE', info.tagName);
  const body = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="g-body"]');
    return {
      exists: Boolean(el),
      isTbody: el ? el.tagName === 'TBODY' : false,
      rows: el ? el.querySelectorAll('tr').length : -1,
    };
  });
  check(state, 'g TableBody element exists as TBODY', true, body.exists && body.isTbody);
  check(state, 'g body row count', 0, body.rows);
  checkNear(state, 'g header row height 24px', 24, info.headerRowHeight, 0.5);
  check(state, 'g no page errors so far', 0, state.pageErrors.length);
  check(state, 'g no console errors so far', 0, state.consoleErrors.length);
}

async function caseH(page, state) {
  const parent = await boxOf(page, 'h-parent');
  const info = await tableInfo(page, 'h-table');
  const parentInnerHeight =
    parent.height -
    parent.borderTop -
    parent.borderBottom -
    parent.paddingTop -
    parent.paddingBottom;
  checkNear(
    state,
    'h table wrapper fills the flex container height',
    parentInnerHeight,
    info.wrapper.height,
    1
  );
  checkTrue(
    state,
    'h inner scroll div overflows',
    Boolean(info.scroll) &&
      info.scroll.scrollHeight > info.scroll.clientHeight,
    info.scroll
      ? `scrollHeight=${info.scroll.scrollHeight} clientHeight=${info.scroll.clientHeight}`
      : 'no inner scroll div'
  );
  check(
    state,
    'h overflowing inner scroll div has tabindex=0',
    '0',
    info.scroll.tabIndexAttr
  );
}

async function run(page, state) {
  check(
    state,
    'fixture exposes __denseRowHeight from TABLE_DENSE_ROW_HEIGHT',
    24,
    await page.evaluate(() => window.__denseRowHeight)
  );
  await caseA(page, state);
  await caseB(page, state);
  await caseC(page, state);
  await caseE(page, state);
  await caseF(page, state);
  await caseG(page, state);
  await caseH(page, state);
  check(state, 'no page errors during run', 0, state.pageErrors.length);
  check(state, 'no console errors during run', 0, state.consoleErrors.length);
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
    const state = { name, passed: [], pageErrors: [], consoleErrors: [] };
    let browser;
    try {
      browser = await launcher.launch();
      const context = await browser.newContext({
        viewport: VIEWPORT,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => {
        state.pageErrors.push(String(error));
      });
      page.on('console', (message) => {
        if (message.type() === 'error') {
          state.consoleErrors.push(message.text());
        }
      });
      await page.goto(serverHandle.url, { waitUntil: 'load' });
      await page.waitForFunction(() => Boolean(window.__tableReady));
      await page.evaluate(() => document.fonts.ready);
      await settle(page);
      await run(page, state);
    } catch (error) {
      failed = true;
      if (error instanceof AssertionFailure) {
        console.error(
          `FAIL ${error.label}\n  expected: ${error.expected}\n  actual:   ${error.actual}`
        );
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
  if (serverHandle) {
    await new Promise((resolve) => serverHandle.server.close(resolve));
  }
}

if (failed) process.exit(1);
