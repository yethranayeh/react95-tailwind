// R95-17 probe driver: build the committed page, serve the build, drive Chromium.
//
//   node tasks/decisions/probes/r95-17/run.mjs
//
// Prints one PASS/FAIL line per assertion, the measurements each assertion was taken from,
// and exits 1 when any assertion fails. The build goes to the OS temp directory; the
// committed directory holds source only.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';
import { build } from 'vite';

import { outDir } from './vite.config.mjs';

const require = createRequire(import.meta.url);
const pagePath = '/tasks/decisions/probes/r95-17/index.html';
const probeDir = fileURLToPath(new URL('./', import.meta.url));

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff'
};

const round = value => Math.round(value * 100) / 100;

const results = [];
const assert = (label, ok, detail) => {
  results.push({ label, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${detail === undefined ? '' : ` — ${detail}`}`);
};
const info = (label, value) => {
  console.log(`     ${label}: ${typeof value === 'string' ? value : JSON.stringify(value)}`);
};

const rectText = rect =>
  rect
    ? `x ${rect.x} y ${rect.y} ${rect.width}x${rect.height} (right ${rect.right}, bottom ${rect.bottom})`
    : 'none';

const focusText = focus =>
  `${focus.matchesTrigger ? 'the trigger' : 'not the trigger'} (${focus.tag}${
    focus.role ? `[role=${focus.role}]` : ''
  }${focus.text ? ` "${focus.text.trim()}"` : ''})`;

const insideViewport = (rect, viewport) =>
  Boolean(rect) &&
  rect.x >= -0.5 &&
  rect.y >= -0.5 &&
  rect.right <= viewport.width + 0.5 &&
  rect.bottom <= viewport.height + 0.5;

const describe = (page, probe) =>
  page.evaluate(name => {
    const roundValue = value => Math.round(value * 100) / 100;
    const rectOf = element => {
      if (!element) {
        return null;
      }
      const box = element.getBoundingClientRect();
      return {
        x: roundValue(box.x),
        y: roundValue(box.y),
        width: roundValue(box.width),
        height: roundValue(box.height),
        right: roundValue(box.right),
        bottom: roundValue(box.bottom)
      };
    };

    const scope = document.querySelector(`[data-probe="${name}"]`);
    const trigger = scope ? scope.querySelector('[role="button"]') : null;
    const list = scope ? scope.querySelector('[role="listbox"]') : null;
    const wrapper = trigger ? trigger.parentElement : null;
    const style = list ? getComputedStyle(list) : null;
    const active = document.activeElement;

    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      trigger: rectOf(trigger),
      list: rectOf(list),
      open: list ? list.matches(':popover-open') : false,
      position: style ? style.position : null,
      side: list ? list.dataset.side ?? null : null,
      align: list ? list.dataset.align ?? null : null,
      availableHeight: list
        ? list.style.getPropertyValue('--available-height')
        : null,
      availableWidth: list
        ? list.style.getPropertyValue('--available-width')
        : null,
      anchorWidth: list ? list.style.getPropertyValue('--anchor-width') : null,
      maxHeight: style ? style.maxHeight : null,
      scrollHeight: list ? list.scrollHeight : null,
      clientHeight: list ? list.clientHeight : null,
      optionCount: list ? list.querySelectorAll('[role="option"]').length : 0,
      label: trigger ? trigger.querySelector('div')?.textContent ?? '' : null,
      value: wrapper
        ? wrapper.querySelector('input[type="hidden"]')?.value ?? null
        : null,
      expanded: trigger ? trigger.getAttribute('aria-expanded') : null,
      listboxes: document.querySelectorAll('[role="listbox"]').length,
      focus: {
        matchesTrigger: active === trigger,
        tag: active ? active.tagName : null,
        role: active ? active.getAttribute('role') : null,
        text: active ? String(active.textContent ?? '').slice(0, 40) : null
      }
    };
  }, probe);

const waitOpen = (page, probe) =>
  page.waitForFunction(name => {
    const scope = document.querySelector(`[data-probe="${name}"]`);
    const list = scope ? scope.querySelector('[role="listbox"]') : null;
    return Boolean(
      list && list.matches(':popover-open') && list.hasAttribute('data-side')
    );
  }, probe);

const waitClosed = (page, probe) =>
  page.waitForFunction(name => {
    const scope = document.querySelector(`[data-probe="${name}"]`);
    return Boolean(scope) && !scope.querySelector('[role="listbox"]');
  }, probe);

const serve = async root => {
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://127.0.0.1');
    const file = path.join(root, decodeURIComponent(pathname));

    if (!file.startsWith(root)) {
      response.writeHead(403).end('forbidden');
      return;
    }

    try {
      const body = await readFile(file);
      response.writeHead(200, {
        'content-type': MIME[path.extname(file)] ?? 'application/octet-stream'
      });
      response.end(body);
    } catch {
      response.writeHead(404).end('not found');
    }
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`, server };
};

const openPage = async (browser, origin) => {
  const context = await browser.newContext({ viewport: { width: 800, height: 600 } });
  const page = await context.newPage();
  const errors = [];

  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });

  await page.goto(`${origin}${pagePath}`, { waitUntil: 'load' });
  await page.waitForSelector('[data-probe="top-left"] [role="button"]');
  await page.waitForSelector('[data-probe="bottom-right"] [role="button"]');

  return { errors, page };
};

const main = async () => {
  console.log(`probe: ${probeDir}`);
  console.log(`vite ${require('vite/package.json').version}, playwright ${require('playwright/package.json').version}`);

  await build({ configFile: path.join(probeDir, 'vite.config.mjs'), logLevel: 'warn' });
  const { origin, server } = await serve(outDir);
  const browser = await chromium.launch();
  console.log(`chromium ${browser.version()}, build served from ${outDir} at ${origin}`);

  try {
    const { errors, page } = await openPage(browser, origin);
    const top = page.locator('[data-probe="top-left"] [role="button"]');
    const bottom = page.locator('[data-probe="bottom-right"] [role="button"]');
    const viewport = { width: 800, height: 600 };

    // 1. Bottom-right select: the menu flips above the trigger and stays on screen.
    console.log('\n# 1. open the bottom-right select');
    await bottom.click();
    await waitOpen(page, 'bottom-right');
    let state = await describe(page, 'bottom-right');
    info('viewport', state.viewport);
    info('trigger rect', rectText(state.trigger));
    info('list rect', rectText(state.list));
    info('position / data-side / data-align', `${state.position} / ${state.side} / ${state.align}`);
    info('--available-height / --available-width / --anchor-width', `${state.availableHeight} / ${state.availableWidth} / ${state.anchorWidth}`);
    info('max-height / scroll / client', `${state.maxHeight} / ${state.scrollHeight} / ${state.clientHeight}`);
    info('options', state.optionCount);
    info('focus', state.focus);

    assert('bottom-right: the listbox is open (:popover-open)', state.open === true);
    assert(
      'bottom-right: computed position is fixed',
      state.position === 'fixed',
      state.position
    );
    assert(
      'bottom-right: the listbox sits fully inside the 800x600 viewport',
      insideViewport(state.list, state.viewport),
      rectText(state.list)
    );
    assert(
      'bottom-right: data-side is "top" after the flip',
      state.side === 'top',
      state.side
    );
    assert(
      'bottom-right: --available-height is a px value',
      /^[\d.]+px$/.test(String(state.availableHeight)),
      state.availableHeight
    );

    await bottom.click();
    await waitClosed(page, 'bottom-right');
    state = await describe(page, 'bottom-right');
    assert(
      'bottom-right: closing removes the listbox from the document',
      state.listboxes === 0 && state.expanded === 'false',
      `listboxes ${state.listboxes}, aria-expanded ${state.expanded}`
    );

    // 2. Top-left select: no flip, the menu opens below and stays on screen.
    console.log('\n# 2. open the top-left select');
    await top.click();
    await waitOpen(page, 'top-left');
    state = await describe(page, 'top-left');
    info('trigger rect', rectText(state.trigger));
    info('list rect', rectText(state.list));
    info('position / data-side / data-align', `${state.position} / ${state.side} / ${state.align}`);
    info('--available-height', state.availableHeight);

    assert(
      'top-left: data-side is "bottom" (no flip)',
      state.side === 'bottom',
      state.side
    );
    assert(
      'top-left: the listbox sits fully inside the 800x600 viewport',
      insideViewport(state.list, state.viewport),
      rectText(state.list)
    );

    await top.click();
    await waitClosed(page, 'top-left');
    state = await describe(page, 'top-left');
    assert(
      'top-left: closing removes the listbox from the document',
      state.listboxes === 0 && state.expanded === 'false',
      `listboxes ${state.listboxes}, aria-expanded ${state.expanded}`
    );

    // 3. Keyboard: ArrowDown twice from the open, selected option, then Enter.
    console.log('\n# 3. keyboard selection');
    info('value before', (await describe(page, 'top-left')).value);
    await top.click();
    await waitOpen(page, 'top-left');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await waitClosed(page, 'top-left');
    state = await describe(page, 'top-left');
    info('value after / label', `${state.value} / ${state.label}`);
    info('focus', state.focus);

    assert(
      'keyboard: two ArrowDown presses and Enter move the value from win95 to winme',
      state.value === 'winme',
      `${state.value} (label "${state.label}")`
    );
    assert(
      'keyboard: the listbox closes on Enter',
      state.listboxes === 0 && state.expanded === 'false',
      `listboxes ${state.listboxes}, aria-expanded ${state.expanded}`
    );
    assert(
      'keyboard: focus returns to the trigger',
      state.focus.matchesTrigger === true,
      focusText(state.focus)
    );

    // 4. Escape closes and returns focus.
    console.log('\n# 4. Escape');
    await top.click();
    await waitOpen(page, 'top-left');
    info('focus while open', (await describe(page, 'top-left')).focus);
    await page.keyboard.press('Escape');
    await waitClosed(page, 'top-left');
    state = await describe(page, 'top-left');
    info('focus after Escape', state.focus);

    assert(
      'Escape: the listbox closes',
      state.listboxes === 0 && state.expanded === 'false',
      `listboxes ${state.listboxes}, aria-expanded ${state.expanded}`
    );
    assert(
      'Escape: focus returns to the trigger',
      state.focus.matchesTrigger === true,
      focusText(state.focus)
    );

    // 5. A mousedown outside the wrapper closes the list without pulling focus back.
    //    Opened from the keyboard, the dropdown focuses the active option, so the trigger
    //    is not the focus target when the outside mousedown lands: the assertion is not
    //    vacuous.
    console.log('\n# 5. outside mousedown');
    await page.keyboard.press('ArrowDown');
    await waitOpen(page, 'top-left');
    state = await describe(page, 'top-left');
    info('focus while open', state.focus);
    await page.mouse.click(400, 300);
    await waitClosed(page, 'top-left');
    state = await describe(page, 'top-left');
    info('value after the outside mousedown', state.value);
    info('focus after the outside mousedown', state.focus);

    assert(
      'outside mousedown: the listbox closes',
      state.listboxes === 0 && state.expanded === 'false',
      `listboxes ${state.listboxes}, aria-expanded ${state.expanded}`
    );
    assert(
      'outside mousedown: focus is not moved to the trigger',
      state.focus.matchesTrigger === false,
      focusText(state.focus)
    );

    // 6. Touch: a tap opens, a second tap selects.
    console.log('\n# 6. touch');
    const touchContext = await browser.newContext({
      hasTouch: true,
      viewport: { width: 800, height: 600 }
    });
    const touchPage = await touchContext.newPage();
    const touchErrors = [];
    touchPage.on('pageerror', error => touchErrors.push(String(error)));
    await touchPage.goto(`${origin}${pagePath}`, { waitUntil: 'load' });
    await touchPage.waitForSelector('[data-probe="top-left"] [role="button"]');

    const triggerBox = await touchPage
      .locator('[data-probe="top-left"] [role="button"]')
      .boundingBox();
    await touchPage.touchscreen.tap(
      triggerBox.x + triggerBox.width / 2,
      triggerBox.y + triggerBox.height / 2
    );
    await waitOpen(touchPage, 'top-left');
    info('opened by tap', (await describe(touchPage, 'top-left')).side);

    const optionBox = await touchPage
      .locator('[data-probe="top-left"] [role="option"]')
      .nth(1)
      .boundingBox();
    info(
      'second option',
      await touchPage
        .locator('[data-probe="top-left"] [role="option"]')
        .nth(1)
        .textContent()
    );
    await touchPage.touchscreen.tap(
      optionBox.x + optionBox.width / 2,
      optionBox.y + optionBox.height / 2
    );
    await waitClosed(touchPage, 'top-left');
    state = await describe(touchPage, 'top-left');
    info('value after the second tap / label', `${state.value} / ${state.label}`);
    info('focus after the second tap', state.focus);
    info('touch page errors', touchErrors.length === 0 ? 'none' : touchErrors);

    assert(
      'touch: tapping the trigger and the second option changes the value to win20',
      state.value === 'win20',
      `${state.value} (label "${state.label}")`
    );
    assert(
      'touch: the listbox closes after tapping the option',
      state.listboxes === 0 && state.expanded === 'false',
      `listboxes ${state.listboxes}, aria-expanded ${state.expanded}`
    );
    assert(
      'touch: focus returns to the trigger',
      state.focus.matchesTrigger === true,
      focusText(state.focus)
    );

    await touchContext.close();

    // 7. FormData from a real form around the select (kept after the keyboard selection).
    console.log('\n# 7. FormData');
    const form = await page.evaluate(() => {
      const element = document.getElementById('probe-form');
      const data = new FormData(element);
      const entry = [...data.entries()].find(([name]) => name === 'edition');
      return {
        entries: [...data.entries()],
        name: entry ? entry[0] : null,
        value: entry ? entry[1] : null,
        type: entry ? typeof entry[1] : null
      };
    });
    info('FormData entries', form.entries);
    info('hidden input value', (await describe(page, 'top-left')).value);

    assert(
      'FormData: the form carries edition -> "winme" as a string',
      form.name === 'edition' && form.value === 'winme' && form.type === 'string',
      `${form.name} -> ${JSON.stringify(form.value)} (${form.type})`
    );

    info('page errors', errors.length === 0 ? 'none' : errors);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }

  const failed = results.filter(result => !result.ok);
  console.log(`\n${results.length - failed.length}/${results.length} assertions PASS`);
  return failed.length === 0 ? 0 : 1;
};

main()
  .then(code => {
    process.exitCode = code;
  })
  .catch(error => {
    console.error(`probe error: ${error?.message ?? error}`);
    if (error?.stack) {
      console.error(error.stack);
    }
    process.exitCode = 2;
  });
