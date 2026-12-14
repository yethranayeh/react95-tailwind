// R95-22 probe driver: build the committed page, serve the build, drive Chromium.
//
//   node tasks/decisions/probes/r95-22/run.mjs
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
const pagePath = '/tasks/decisions/probes/r95-22/index.html';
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

const insideViewport = (rect, viewport) =>
  Boolean(rect) &&
  rect.x >= -0.5 &&
  rect.y >= -0.5 &&
  rect.right <= viewport.width + 0.5 &&
  rect.bottom <= viewport.height + 0.5;

const waitFor = async (page, fn, arg, timeout = 4000) => {
  try {
    await page.waitForFunction(fn, arg, { timeout });
    return true;
  } catch {
    return false;
  }
};

const waitVisible = (page, probe, timeout = 4000) =>
  waitFor(
    page,
    name => {
      const scope = document.querySelector(`[data-probe="${name}"]`);
      const tip = scope ? scope.querySelector('[data-testid="tooltip"]') : null;
      if (!tip) {
        return false;
      }
      return (
        getComputedStyle(tip).display !== 'none' &&
        tip.getBoundingClientRect().width > 0
      );
    },
    probe,
    timeout
  );

const waitHidden = (page, probe, timeout = 4000) =>
  waitFor(
    page,
    name => {
      const scope = document.querySelector(`[data-probe="${name}"]`);
      const tip = scope ? scope.querySelector('[data-testid="tooltip"]') : null;
      if (!tip) {
        return true;
      }
      return (
        getComputedStyle(tip).display === 'none' ||
        tip.getBoundingClientRect().width === 0
      );
    },
    probe,
    timeout
  );

const waitPlaced = (page, probe, side, timeout = 4000) =>
  waitFor(
    page,
    ({ name, expectedSide }) => {
      const scope = document.querySelector(`[data-probe="${name}"]`);
      const tip = scope ? scope.querySelector('[data-testid="tooltip"]') : null;
      if (!tip) {
        return false;
      }
      return (
        getComputedStyle(tip).display !== 'none' &&
        tip.getBoundingClientRect().width > 0 &&
        tip.dataset.side === expectedSide
      );
    },
    { name: probe, expectedSide: side },
    timeout
  );

const waitAligned = (page, probe, side, timeout, anchorTop) =>
  waitFor(
    page,
    ({ name, side: expectedSide, anchorTop: expectedTop }) => {
      const scope = document.querySelector(`[data-probe="${name}"]`);
      const wrapper = scope
        ? scope.querySelector('[data-testid="tooltip-wrapper"]')
        : null;
      const tip = wrapper ? wrapper.querySelector('[data-testid="tooltip"]') : null;
      if (!wrapper || !tip || getComputedStyle(tip).display === 'none') {
        return false;
      }
      const a = wrapper.getBoundingClientRect();
      const t = tip.getBoundingClientRect();
      if (t.width === 0) {
        return false;
      }
      if (typeof expectedTop === 'number' && Math.abs(a.top - expectedTop) > 1) {
        return false;
      }
      let gap;
      if (expectedSide === 'top') gap = a.top - t.bottom;
      else if (expectedSide === 'bottom') gap = t.top - a.bottom;
      else if (expectedSide === 'left') gap = a.left - t.right;
      else gap = t.left - a.right;
      const vertical = expectedSide === 'top' || expectedSide === 'bottom';
      const cross = vertical
        ? t.left + t.width / 2 - (a.left + a.width / 2)
        : t.top + t.height / 2 - (a.top + a.height / 2);
      return Math.abs(gap - 4) <= 1 && Math.abs(cross) <= 1;
    },
    { name: probe, side, anchorTop },
    timeout
  );

const geometry = (state, side) => {
  const a = state.wrapper;
  const t = state.tip;
  if (!a || !t) {
    return { gap: null, cross: null };
  }
  let gap;
  if (side === 'top') gap = round(a.y - t.bottom);
  else if (side === 'bottom') gap = round(t.y - a.bottom);
  else if (side === 'left') gap = round(a.x - t.right);
  else gap = round(t.x - a.right);
  const vertical = side === 'top' || side === 'bottom';
  const cross = vertical
    ? round(t.x + t.width / 2 - (a.x + a.width / 2))
    : round(t.y + t.height / 2 - (a.y + a.height / 2));
  return { gap, cross };
};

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
    const wrapper = scope
      ? scope.querySelector('[data-testid="tooltip-wrapper"]')
      : null;
    const tip = wrapper ? wrapper.querySelector('[data-testid="tooltip"]') : null;
    const child = wrapper
      ? wrapper.querySelector('button, [tabindex]')
      : null;
    const style = tip ? getComputedStyle(tip) : null;
    const active = document.activeElement;

    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      scrollY: window.scrollY,
      wrapper: rectOf(wrapper),
      tip: rectOf(tip),
      visible: Boolean(
        tip &&
          style &&
          style.display !== 'none' &&
          tip.getBoundingClientRect().width > 0
      ),
      display: style ? style.display : null,
      position: style ? style.position : null,
      side: tip ? tip.dataset.side ?? null : null,
      align: tip ? tip.dataset.align ?? null : null,
      availableHeight: tip
        ? tip.style.getPropertyValue('--available-height')
        : null,
      tipId: tip ? tip.getAttribute('id') : null,
      tipRole: tip ? tip.getAttribute('role') : null,
      wrapperTabindex: wrapper ? wrapper.getAttribute('tabindex') : null,
      wrapperDescribedBy: wrapper
        ? wrapper.getAttribute('aria-describedby')
        : null,
      child: child
        ? {
            tag: child.tagName,
            tabindex: child.getAttribute('tabindex'),
            describedBy: child.getAttribute('aria-describedby')
          }
        : null,
      active: {
        tag: active ? active.tagName : null,
        id: active ? active.id || null : null,
        isScopeWrapper: active === wrapper
      }
    };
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
  const problems = [];

  page.on('pageerror', error => problems.push(`pageerror: ${error}`));
  page.on('console', message => {
    if (message.type() === 'error' || message.type() === 'warning') {
      problems.push(`${message.type()}: ${message.text()}`);
    }
  });

  await page.goto(`${origin}${pagePath}`, { waitUntil: 'load' });
  await page.waitForSelector('[data-probe="plain"] [data-testid="tooltip-wrapper"]');
  await page.waitForSelector('[data-probe="timing"] [data-testid="tooltip-wrapper"]');

  return { problems, page };
};

const main = async () => {
  console.log(`probe: ${probeDir}`);
  console.log(
    `vite ${require('vite/package.json').version}, playwright ${require('playwright/package.json').version}`
  );

  await build({ configFile: path.join(probeDir, 'vite.config.mjs'), logLevel: 'warn' });
  const { origin, server } = await serve(outDir);
  const browser = await chromium.launch();
  console.log(`chromium ${browser.version()}, build served from ${outDir} at ${origin}`);

  try {
    const { problems, page } = await openPage(browser, origin);

    // 1. Plain content: the wrapper itself is the trigger.
    console.log('\n# 1. plain content: the wrapper is the trigger');
    let state = await describe(page, 'plain');
    info(
      'wrapper tabindex / aria-describedby',
      `${state.wrapperTabindex} / ${state.wrapperDescribedBy}`
    );
    info('tip id / role', `${state.tipId} / ${state.tipRole}`);
    info('child', state.child);

    assert(
      'plain: wrapper has tabindex="0"',
      state.wrapperTabindex === '0',
      String(state.wrapperTabindex)
    );
    assert(
      'plain: wrapper aria-describedby equals the tip id',
      Boolean(state.tipId) && state.wrapperDescribedBy === state.tipId,
      `${state.wrapperDescribedBy} vs ${state.tipId}`
    );
    assert(
      'plain: the tip has role="tooltip" and a non-empty id',
      state.tipRole === 'tooltip' && Boolean(state.tipId),
      `${state.tipRole} #${state.tipId}`
    );

    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await page.keyboard.press('Tab');
    state = await describe(page, 'plain');
    info('focus after Tab', state.active);
    assert(
      'plain: Tab from page start focuses the wrapper',
      state.active.isScopeWrapper === true,
      JSON.stringify(state.active)
    );
    const plainShown = await waitVisible(page, 'plain', 2000);
    state = await describe(page, 'plain');
    info('tip display / rect after focus', `${state.display} / ${rectText(state.tip)}`);
    assert(
      'plain: focusing the wrapper shows the tip',
      plainShown && state.visible,
      `${state.display} ${rectText(state.tip)}`
    );
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await waitHidden(page, 'plain', 2000);

    // 2. A span with tabindex="0": the child is focusable, so the child is the trigger.
    console.log('\n# 2. span child with tabindex="0"');
    state = await describe(page, 'plain-focusable');
    info(
      'wrapper tabindex / aria-describedby',
      `${state.wrapperTabindex} / ${state.wrapperDescribedBy}`
    );
    info('child', state.child);
    info('tip id', state.tipId);

    assert(
      'plain-focusable: wrapper has no tabindex',
      state.wrapperTabindex === null,
      String(state.wrapperTabindex)
    );
    assert(
      'plain-focusable: wrapper has no aria-describedby',
      state.wrapperDescribedBy === null,
      String(state.wrapperDescribedBy)
    );
    assert(
      'plain-focusable: the span child carries aria-describedby equal to the tip id',
      Boolean(state.tipId) && state.child?.describedBy === state.tipId,
      `${state.child?.describedBy} vs ${state.tipId}`
    );
    await page.locator('[data-probe="plain-focusable"] span[tabindex="0"]').focus();
    const focusableShown = await waitVisible(page, 'plain-focusable', 2000);
    state = await describe(page, 'plain-focusable');
    info('focusable child tip after focus', `${state.display} ${rectText(state.tip)}`);
    assert(
      'plain-focusable: focusing the span child shows the tip',
      focusableShown && state.visible,
      `${state.display} ${rectText(state.tip)}`
    );
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await waitHidden(page, 'plain-focusable', 2000);

    // 3. Button child: the button is the trigger and the tab order skips the wrapper.
    console.log('\n# 3. button child');
    state = await describe(page, 'button');
    info(
      'wrapper tabindex / aria-describedby',
      `${state.wrapperTabindex} / ${state.wrapperDescribedBy}`
    );
    info('child', state.child);
    info('tip id', state.tipId);

    assert(
      'button: wrapper has no tabindex',
      state.wrapperTabindex === null,
      String(state.wrapperTabindex)
    );
    assert(
      'button: wrapper has no aria-describedby',
      state.wrapperDescribedBy === null,
      String(state.wrapperDescribedBy)
    );
    assert(
      'button: the button child carries aria-describedby equal to the tip id',
      state.child?.tag === 'BUTTON' &&
        Boolean(state.tipId) &&
        state.child?.describedBy === state.tipId,
      `${state.child?.tag} ${state.child?.describedBy} vs ${state.tipId}`
    );

    await page.locator('[data-probe="plain-focusable"] span[tabindex="0"]').focus();
    await page.keyboard.press('Tab');
    state = await describe(page, 'button');
    info('focus after one Tab', state.active);
    assert(
      'button: Tab from the preceding element lands on the button, not the wrapper',
      state.active.id === 'tooltip-button' && state.active.isScopeWrapper === false,
      JSON.stringify(state.active)
    );
    const buttonShown = await waitVisible(page, 'button', 2000);
    state = await describe(page, 'button');
    info('button tip after focus', `${state.display} ${rectText(state.tip)}`);
    assert(
      'button: focusing the button shows the tip',
      buttonShown && state.visible,
      `${state.display} ${rectText(state.tip)}`
    );
    await page.keyboard.press('Tab');
    state = await describe(page, 'button');
    info('focus after the second Tab', state.active);
    assert(
      'button: the next Tab skips the wrapper and lands on the following button',
      state.active.id === 'after-button' && state.active.isScopeWrapper === false,
      JSON.stringify(state.active)
    );
    await waitHidden(page, 'button', 2000);

    // 4. Placements: four triggers with room on every requested side.
    console.log('\n# 4. placements');
    for (const side of ['top', 'bottom', 'left', 'right']) {
      const probe = `place-${side}`;
      await page
        .locator(`[data-probe="${probe}"] [data-testid="tooltip-wrapper"]`)
        .focus();
      const placed = await waitPlaced(page, probe, side, 2500);
      state = await describe(page, probe);
      const { gap, cross } = geometry(state, side);
      info(`${side}: anchor rect`, rectText(state.wrapper));
      info(`${side}: tip rect`, rectText(state.tip));
      info(
        `${side}: data-side / position / gap / cross-axis centre offset`,
        `${state.side} / ${state.position} / ${gap} / ${cross}`
      );
      info(`${side}: --available-height`, state.availableHeight);

      assert(
        `${side}: tip shown with data-side="${side}"`,
        placed && state.side === side && state.visible,
        `${state.side} (${state.display})`
      );
      assert(
        `${side}: computed position is fixed`,
        state.position === 'fixed',
        state.position
      );
      assert(
        `${side}: tip sits on the ${side} side with a 4px gap`,
        gap !== null && Math.abs(gap - 4) <= 1,
        `gap ${gap}px`
      );
      assert(
        `${side}: tip is centred on the cross axis within 1px`,
        cross !== null && Math.abs(cross) <= 1,
        `offset ${cross}px`
      );
      assert(
        `${side}: tip stays inside the viewport`,
        state.visible && insideViewport(state.tip, state.viewport),
        rectText(state.tip)
      );

      await page.keyboard.press('Escape');
      await waitHidden(page, probe, 2000);
    }

    // 5. Flips at the viewport edges.
    console.log('\n# 5. flipping at viewport edges');
    await page
      .locator('[data-probe="flip-top"] [data-testid="tooltip-wrapper"]')
      .focus();
    const flipTopPlaced = await waitPlaced(page, 'flip-top', 'bottom', 2500);
    state = await describe(page, 'flip-top');
    info('flip-top anchor rect', rectText(state.wrapper));
    info('flip-top tip rect / data-side', `${rectText(state.tip)} / ${state.side}`);
    assert(
      'flip-top: requested top at the viewport top flips to data-side="bottom"',
      flipTopPlaced && state.side === 'bottom',
      `data-side ${state.side}`
    );
    assert(
      'flip-top: the flipped tip stays inside the viewport',
      state.visible && insideViewport(state.tip, state.viewport),
      rectText(state.tip)
    );
    await page.keyboard.press('Escape');
    await waitHidden(page, 'flip-top', 2000);

    await page
      .locator('[data-probe="flip-left"] [data-testid="tooltip-wrapper"]')
      .focus();
    const flipLeftPlaced = await waitPlaced(page, 'flip-left', 'right', 2500);
    state = await describe(page, 'flip-left');
    info('flip-left anchor rect', rectText(state.wrapper));
    info('flip-left tip rect / data-side', `${rectText(state.tip)} / ${state.side}`);
    assert(
      'flip-left: requested left at the left edge flips to data-side="right"',
      flipLeftPlaced && state.side === 'right',
      `data-side ${state.side}`
    );
    assert(
      'flip-left: the flipped tip stays inside the viewport',
      state.visible && insideViewport(state.tip, state.viewport),
      rectText(state.tip)
    );
    await page.keyboard.press('Escape');
    await waitHidden(page, 'flip-left', 2000);

    // 6. Scroll container: the tip follows the anchor inside a scrolling box.
    console.log('\n# 6. scroll container');
    await page
      .locator('[data-probe="scroll-container"] [data-testid="tooltip-wrapper"]')
      .focus();
    await waitPlaced(page, 'scroll-container', 'top', 2500);
    state = await describe(page, 'scroll-container');
    const beforeContainer = geometry(state, 'top');
    const containerAnchorTop = state.wrapper.y;
    info(
      'container: anchor / tip before scroll',
      `${rectText(state.wrapper)} / ${rectText(state.tip)} (gap ${beforeContainer.gap}, cross ${beforeContainer.cross})`
    );

    const scrolled = await page.evaluate(() => {
      const box = document.querySelector('[data-testid="scroll-box"]');
      box.scrollTop = 25;
      return box.scrollTop;
    });
    info('container: scrollTop set', scrolled);
    const containerAligned = await waitAligned(
      page,
      'scroll-container',
      'top',
      3000,
      containerAnchorTop - scrolled
    );
    state = await describe(page, 'scroll-container');
    const afterContainer = geometry(state, 'top');
    info(
      'container: anchor / tip after scroll',
      `${rectText(state.wrapper)} / ${rectText(state.tip)} (gap ${afterContainer.gap}, cross ${afterContainer.cross})`
    );
    assert(
      'scroll container: the anchor moved with the container scroll',
      scrolled > 0 && Math.abs(state.wrapper.y - (containerAnchorTop - scrolled)) <= 1,
      `anchor moved ${round(state.wrapper.y - containerAnchorTop)}px`
    );
    assert(
      'scroll container: the tip keeps its 4px gap and centring after the scroll',
      containerAligned &&
        Math.abs(afterContainer.gap - 4) <= 1 &&
        Math.abs(afterContainer.cross) <= 1,
      `gap ${afterContainer.gap}px, cross ${afterContainer.cross}px`
    );
    await page.keyboard.press('Escape');
    const containerHidden = await waitHidden(page, 'scroll-container', 2000);
    assert(
      'scroll container: Escape hides the tip, leaving no engine error',
      containerHidden,
      `hidden ${containerHidden}`
    );

    // 7. Window scroll: the tip follows an anchor that moves with the document.
    console.log('\n# 7. window scroll');
    await page
      .locator('[data-probe="scroll-window"] [data-testid="tooltip-wrapper"]')
      .focus();
    await waitPlaced(page, 'scroll-window', 'top', 2500);
    state = await describe(page, 'scroll-window');
    const beforeWindow = geometry(state, 'top');
    const windowAnchorTop = state.wrapper.y;
    info(
      'window: anchor / tip before scroll',
      `${rectText(state.wrapper)} / ${rectText(state.tip)} (gap ${beforeWindow.gap}, cross ${beforeWindow.cross})`
    );

    const scrollY = await page.evaluate(() => {
      window.scrollTo(0, 80);
      return window.scrollY;
    });
    const windowAligned = await waitAligned(
      page,
      'scroll-window',
      'top',
      3000,
      windowAnchorTop - 80
    );
    state = await describe(page, 'scroll-window');
    const afterWindow = geometry(state, 'top');
    info('window: scrollY', scrollY);
    info(
      'window: anchor / tip after scroll',
      `${rectText(state.wrapper)} / ${rectText(state.tip)} (gap ${afterWindow.gap}, cross ${afterWindow.cross})`
    );
    assert(
      'window scroll: the page scrolled 80px and the anchor moved with it',
      scrollY === 80 && Math.abs(state.wrapper.y - (windowAnchorTop - 80)) <= 1,
      `scrollY ${scrollY}, anchor moved ${round(state.wrapper.y - windowAnchorTop)}px`
    );
    assert(
      'window scroll: the tip follows the anchor and keeps its 4px gap and centring',
      windowAligned &&
        Math.abs(afterWindow.gap - 4) <= 1 &&
        Math.abs(afterWindow.cross) <= 1,
      `gap ${afterWindow.gap}px, cross ${afterWindow.cross}px`
    );

    await page.evaluate(() => window.scrollTo(0, 0));
    const windowAlignedBack = await waitAligned(
      page,
      'scroll-window',
      'top',
      3000,
      windowAnchorTop
    );
    state = await describe(page, 'scroll-window');
    const backWindow = geometry(state, 'top');
    info(
      'window: anchor / tip after scrolling back',
      `${rectText(state.wrapper)} / ${rectText(state.tip)} (gap ${backWindow.gap}, cross ${backWindow.cross})`
    );
    assert(
      'window scroll: scrolling back repositions the tip again',
      windowAlignedBack &&
        Math.abs(backWindow.gap - 4) <= 1 &&
        Math.abs(backWindow.cross) <= 1,
      `gap ${backWindow.gap}px, cross ${backWindow.cross}px`
    );
    await page.keyboard.press('Escape');
    const windowHidden = await waitHidden(page, 'scroll-window', 2000);
    assert(
      'window scroll: Escape hides the tip, leaving no engine error',
      windowHidden,
      `hidden ${windowHidden}`
    );

    // 8. enterDelay / leaveDelay with real values (250ms / 200ms).
    console.log('\n# 8. enterDelay / leaveDelay (250ms / 200ms)');
    await page.mouse.move(10, 580);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await waitHidden(page, 'timing', 2000);

    const timingBox = await page.locator('#timing-button').boundingBox();
    info('timing button rect', timingBox);
    await page.mouse.move(
      timingBox.x + timingBox.width / 2,
      timingBox.y + timingBox.height / 2
    );
    const enterStart = Date.now();
    await page.waitForTimeout(100);
    state = await describe(page, 'timing');
    const enterHalfElapsed = Date.now() - enterStart;
    info(
      `after ${enterHalfElapsed}ms of enterDelay 250`,
      `visible ${state.visible}, display ${state.display}`
    );
    assert(
      'delays: the tip is still hidden at half of enterDelay (100ms)',
      state.visible === false,
      `visible ${state.visible} at ${enterHalfElapsed}ms`
    );
    const shownAfterDelay = await waitVisible(page, 'timing', 2500);
    const enterElapsed = Date.now() - enterStart;
    state = await describe(page, 'timing');
    info('timing tip shown after', `${enterElapsed}ms`);
    assert(
      'delays: the tip shows after enterDelay (250ms)',
      shownAfterDelay && state.visible,
      `visible ${state.visible} after ${enterElapsed}ms`
    );

    await page.mouse.move(10, 580);
    const leaveStart = Date.now();
    await page.waitForTimeout(100);
    state = await describe(page, 'timing');
    const leaveHalfElapsed = Date.now() - leaveStart;
    info(
      `after ${leaveHalfElapsed}ms of leaveDelay 200`,
      `visible ${state.visible}, display ${state.display}`
    );
    assert(
      'delays: the tip is still shown at half of leaveDelay (100ms)',
      state.visible === true,
      `visible ${state.visible} at ${leaveHalfElapsed}ms`
    );
    const hiddenAfterLeave = await waitHidden(page, 'timing', 2500);
    const leaveElapsed = Date.now() - leaveStart;
    state = await describe(page, 'timing');
    info('timing tip hidden after', `${leaveElapsed}ms`);
    assert(
      'delays: the tip hides after leaveDelay (200ms)',
      hiddenAfterLeave && state.visible === false,
      `visible ${state.visible} after ${leaveElapsed}ms`
    );

    // 9. Escape cancels a pending open and hides a shown tip immediately.
    console.log('\n# 9. Escape');
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await waitHidden(page, 'timing', 2000);

    await page.locator('#timing-button').focus();
    const pendingStart = Date.now();
    await page.waitForTimeout(60);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    state = await describe(page, 'timing');
    const pendingElapsed = Date.now() - pendingStart;
    info(
      `Escape at 60ms, checked after ${pendingElapsed}ms (enterDelay 250)`,
      `visible ${state.visible}, display ${state.display}`
    );
    assert(
      'Escape: a pending open is cancelled (still hidden after enterDelay passes)',
      state.visible === false,
      `visible ${state.visible} after ${pendingElapsed}ms`
    );
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await waitHidden(page, 'timing', 2000);

    await page.locator('#timing-button').focus();
    const timingShown = await waitVisible(page, 'timing', 2500);
    state = await describe(page, 'timing');
    info('timing tip before Escape', `${state.display} ${rectText(state.tip)}`);
    const escapeStart = Date.now();
    await page.keyboard.press('Escape');
    const immediateHidden = await page.evaluate(() => {
      const tip = document.querySelector(
        '[data-probe="timing"] [data-testid="tooltip"]'
      );
      return Boolean(tip) && getComputedStyle(tip).display === 'none';
    });
    const escapeElapsed = Date.now() - escapeStart;
    info(
      'Escape to hidden',
      `immediate ${immediateHidden} after ${escapeElapsed}ms (leaveDelay 200)`
    );
    assert(
      'Escape: a shown tip hides immediately, before leaveDelay (200ms)',
      timingShown && immediateHidden && escapeElapsed < 200,
      `immediate ${immediateHidden} after ${escapeElapsed}ms`
    );
    await waitHidden(page, 'timing', 500);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });

    // 10. Cleanup and console.
    console.log('\n# 10. cleanup and console');
    await page.mouse.move(10, 580);
    const visibleTips = await page.evaluate(
      () =>
        Array.from(document.querySelectorAll('[data-testid="tooltip"]')).filter(
          tip =>
            getComputedStyle(tip).display !== 'none' &&
            tip.getBoundingClientRect().width > 0
        ).length
    );
    info('visible tips at end', visibleTips);
    assert(
      'cleanup: no tooltip tip is left visible',
      visibleTips === 0,
      `${visibleTips} visible`
    );
    info('console problems', problems.length === 0 ? 'none' : problems);
    assert(
      'console: no page errors, errors or warnings during the run',
      problems.length === 0,
      `${problems.length} problem(s)`
    );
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
