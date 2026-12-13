import { chromium } from 'playwright-core';
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.BASE_URL ?? 'http://localhost:5199';

/* ------------------------------------------------------------------ output */

const checks = [];
function assert(id, name, pass, detail) {
  checks.push({ id, name, pass: !!pass });
  const tail = detail === undefined ? '' : `  [${typeof detail === 'string' ? detail : JSON.stringify(detail)}]`;
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${name}${tail}`);
}
function section(title) {
  console.log(`\n\n===== ${title} =====`);
}
function log(title, value) {
  console.log(`\n--- ${title} ---`);
  console.log(JSON.stringify(value, null, 2));
}

/* ------------------------------------------------------------- page helpers */

const INIT = () => {
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  };
  const attrs = (el) => Object.fromEntries(Array.from(el.attributes).map((a) => [a.name, a.value]));
  const VAR_CANDIDATES = [
    '--radix-popover-content-available-height',
    '--radix-popover-content-available-width',
    '--radix-popover-trigger-width',
    '--radix-popover-trigger-height',
    '--radix-popover-content-transform-origin',
    '--radix-popper-available-height',
    '--radix-popper-available-width',
    '--radix-popper-anchor-width',
    '--radix-popper-anchor-height',
    '--radix-popper-transform-origin',
    '--radix-select-content-available-height',
    '--radix-select-content-available-width',
    '--radix-select-trigger-width',
    '--radix-select-trigger-height',
    '--radix-select-content-transform-origin',
  ];
  window.__rect = rect;
  window.__attrs = attrs;
  window.__describeActive = () => {
    const a = document.activeElement;
    if (!a) return null;
    return {
      tag: a.tagName.toLowerCase(),
      id: a.id || null,
      text: (a.textContent || '').trim().slice(0, 24),
      isBody: a === document.body,
      inContent: !!(a.closest && a.closest('#content')),
      isFocusGuard: !!(a.dataset && 'radixFocusGuard' in a.dataset),
      attrs: attrs(a),
    };
  };
  window.__state = () => {
    const content = document.querySelector('#content');
    const trigger = document.querySelector('#trigger');
    const wrapper = content && content.closest('[data-radix-popper-content-wrapper]');
    const vw = innerWidth;
    const vh = innerHeight;
    const cr = rect(content);
    const inlineVars = {};
    if (content) for (const n of Array.from(content.style)) if (n.startsWith('--')) inlineVars[n] = content.style.getPropertyValue(n);
    const computedVars = {};
    if (content) {
      const cs = getComputedStyle(content);
      for (const n of VAR_CANDIDATES) {
        const v = cs.getPropertyValue(n);
        if (v && v.trim()) computedVars[n] = v.trim();
      }
    }
    const wrapperInlineVars = {};
    if (wrapper) for (const n of Array.from(wrapper.style)) if (n.startsWith('--')) wrapperInlineVars[n] = wrapper.style.getPropertyValue(n);
    return {
      viewport: { width: vw, height: vh },
      contentPresent: !!content,
      contentState: content ? content.getAttribute('data-state') : null,
      contentAttrs: content ? attrs(content) : null,
      role: content ? content.getAttribute('role') : null,
      side: content ? content.getAttribute('data-side') : null,
      align: content ? content.getAttribute('data-align') : null,
      sideOffsetAttr: content ? content.getAttribute('data-side-offset') : null,
      alignOffsetAttr: content ? content.getAttribute('data-align-offset') : null,
      triggerRect: rect(trigger),
      contentRect: cr,
      fullyOnScreen: cr ? cr.left >= 0 && cr.top >= 0 && cr.right <= vw && cr.bottom <= vh : null,
      contentStyleAttr: content ? content.getAttribute('style') : null,
      inlineVars,
      computedVars,
      wrapper: wrapper
        ? {
            tag: wrapper.tagName.toLowerCase(),
            attrs: attrs(wrapper),
            styleAttr: wrapper.getAttribute('style'),
            inlineVars: wrapperInlineVars,
            rect: rect(wrapper),
            computed: (() => {
              const c = getComputedStyle(wrapper);
              return { position: c.position, transform: c.transform, left: c.left, top: c.top, willChange: c.willChange, pointerEvents: c.pointerEvents, zIndex: c.zIndex };
            })(),
          }
        : null,
      contentComputed: content
        ? (() => {
            const c = getComputedStyle(content);
            return { position: c.position, transform: c.transform, top: c.top, left: c.left, willChange: c.willChange, maxHeight: c.maxHeight, overflowY: c.overflowY, zIndex: c.zIndex, outlineStyle: c.outlineStyle };
          })()
        : null,
      trigger: trigger
        ? {
            dataState: trigger.getAttribute('data-state'),
            ariaExpanded: trigger.getAttribute('aria-expanded'),
            ariaControls: trigger.getAttribute('aria-controls'),
            ariaHasPopup: trigger.getAttribute('aria-haspopup'),
            ariaDescribedBy: trigger.getAttribute('aria-describedby'),
          }
        : null,
      triggerAttrs: trigger ? attrs(trigger) : null,
      active: window.__describeActive(),
      guards: Array.from(document.querySelectorAll('[data-radix-focus-guard]')).map((el) => ({ attrs: attrs(el), style: el.getAttribute('style') })),
      bodyAttrs: attrs(document.body),
      bodyStyle: document.body.getAttribute('style'),
      htmlStyle: document.documentElement.getAttribute('style'),
      ariaHidden: Array.from(document.querySelectorAll('[aria-hidden="true"]')).map((el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')),
      inertAttrs: Array.from(document.querySelectorAll('[inert]')).map((el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')),
      headStyles: Array.from(document.head.querySelectorAll('style')).map((s) => (s.textContent || '').slice(0, 200)),
      headStyleCount: document.head.querySelectorAll('style').length,
    };
  };
  window.__dom = () => ({
    bodyChildren: Array.from(document.body.children).map((el) => ({
      tag: el.tagName.toLowerCase(),
      attrs: attrs(el),
      styleAttr: el.getAttribute('style'),
      outerHTML: el.outerHTML.slice(0, 500),
    })),
    headStyles: Array.from(document.head.querySelectorAll('style')).map((s) => (s.textContent || '').slice(0, 300)),
  });
  window.__selectState = () => {
    const content = document.querySelector('#content');
    const trigger = document.querySelector('#trigger');
    const chain = [];
    let n = content;
    while (n && n !== document.body) {
      chain.push({ tag: n.tagName.toLowerCase(), id: n.id || null, attrs: attrs(n), styleAttr: n.getAttribute('style') });
      n = n.parentElement;
    }
    chain.push({ tag: 'body' });
    const selects = Array.from(document.querySelectorAll('select')).map((s) => ({
      attrs: attrs(s),
      styleAttr: s.getAttribute('style'),
      computed: (() => {
        const c = getComputedStyle(s);
        return { position: c.position, width: c.width, height: c.height, clip: c.clip, margin: c.margin, border: c.borderTopWidth, opacity: c.opacity };
      })(),
      form: s.form ? s.form.id || '(unnamed form)' : null,
      options: Array.from(s.options).map((o) => ({ value: o.value, text: o.textContent, selected: o.selected, disabled: o.disabled })),
      value: s.value,
    }));
    const form = document.querySelector('#form');
    let formData = null;
    if (form) formData = Object.fromEntries(new FormData(form).entries());
    const hl = document.querySelector('[data-highlighted]');
    return {
      open: !!content,
      contentState: content ? content.getAttribute('data-state') : null,
      contentAttrs: content ? attrs(content) : null,
      contentRole: content ? content.getAttribute('role') : null,
      activedescendant: content ? content.getAttribute('aria-activedescendant') : null,
      activedescendantText: (() => {
        const id = content && content.getAttribute('aria-activedescendant');
        if (!id) return null;
        const el = document.getElementById(id);
        return el ? el.textContent.trim() : '(missing)';
      })(),
      highlighted: hl ? { id: hl.id || null, text: hl.textContent.trim(), attrs: attrs(hl) } : null,
      items: Array.from(document.querySelectorAll('[role="option"]')).map((el) => ({
        id: el.id || null,
        text: el.textContent.trim(),
        highlighted: el.hasAttribute('data-highlighted'),
        state: el.getAttribute('data-state'),
        ariaSelected: el.getAttribute('aria-selected'),
        tabIndex: el.tabIndex,
      })),
      value: (document.querySelector('#val') || {}).textContent ?? null,
      triggerText: trigger ? (trigger.textContent || '').trim() : null,
      trigger: trigger
        ? {
            dataState: trigger.getAttribute('data-state'),
            ariaExpanded: trigger.getAttribute('aria-expanded'),
            ariaControls: trigger.getAttribute('aria-controls'),
            ariaActivedescendant: trigger.getAttribute('aria-activedescendant'),
          }
        : null,
      chain,
      selects,
      formData,
      styleElementsInContent: content ? Array.from(content.querySelectorAll('style')).map((s) => (s.textContent || '').slice(0, 160)) : [],
      contentHTMLHead: content ? content.innerHTML.slice(0, 300) : null,
      contentRect: rect(content),
      active: window.__describeActive(),
      guards: document.querySelectorAll('[data-radix-focus-guard]').length,
      bodyAttrs: attrs(document.body),
      bodyStyle: document.body.getAttribute('style'),
      htmlStyle: document.documentElement.getAttribute('style'),
      ariaHidden: Array.from(document.querySelectorAll('[aria-hidden="true"]')).map((el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')),
      headStyles: Array.from(document.head.querySelectorAll('style')).map((s) => (s.textContent || '').slice(0, 200)),
      headStyleCount: document.head.querySelectorAll('style').length,
    };
  };
};

const settle = async (page, ms = 80) => {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (ms) await page.waitForTimeout(ms);
};

async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1, ...opts });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const console_ = [];
  page.on('console', (m) => console_.push({ type: m.type(), text: m.text() }));
  page.on('pageerror', (e) => console_.push({ type: 'pageerror', text: String(e) }));
  page.on('dialog', (d) => d.dismiss());
  return { ctx, page, console_ };
}

async function goto(page, query) {
  await page.goto(`${BASE}/${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
}

async function waitOpen(page) {
  await page.waitForSelector('#content[data-state="open"]', { timeout: 4000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('#content');
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  await settle(page);
}

async function waitGone(page, timeout = 2500) {
  try {
    await page.waitForSelector('#content', { state: 'detached', timeout });
    return true;
  } catch {
    return false;
  }
}

const short = (el) => (el ? `${el.tag}${el.id ? '#' + el.id : ''}` : 'null');

/* ------------------------------------------------------------------ probe A */

async function probeA(browser) {
  section('PROBE A — positioning at viewport edge (800x600, trigger fixed 8px from bottom/right)');
  const { ctx, page, console_ } = await newPage(browser);
  await goto(page, '?mode=popover');

  const domBefore = await page.evaluate(() => window.__dom());
  const activeBefore = await page.evaluate(() => window.__describeActive());
  log('A.0 dom before open', domBefore);
  log('A.0 active element before open', activeBefore);

  await page.click('#trigger');
  await waitOpen(page);

  const atOpen = await page.evaluate(() => window.__state());
  log('A.1 state at open (800x600)', atOpen);

  await page.screenshot({ path: path.join(DIR, 'edge.png') });
  console.log(`\nscreenshot written: ${path.join(DIR, 'edge.png')}`);

  const domAfter = await page.evaluate(() => window.__dom());
  log('A.2 dom after open', domAfter);

  const beforeSig = new Set(domBefore.bodyChildren.map((c) => c.outerHTML));
  const added = domAfter.bodyChildren.filter((c) => !beforeSig.has(c.outerHTML));
  log('A.3 body children added by Radix', added);

  const vp = atOpen.viewport;
  const r = atOpen.contentRect;
  const fits = r.left >= 0 && r.top >= 0 && r.right <= vp.width && r.bottom <= vp.height;

  assert('A1', 'popover content mounted through a body-level portal wrapper', !!(atOpen.wrapper && added.some((e) => e.attrs && 'data-radix-popper-content-wrapper' in e.attrs)), `wrapper=${atOpen.wrapper ? 'yes' : 'no'}, bodyLevel=${!!(atOpen.wrapper && atOpen.wrapper.attrs['data-radix-popper-content-wrapper'] !== undefined)}`);
  assert('A2', 'side="bottom" at bottom edge resolves to data-side=top (flip)', atOpen.side === 'top', `data-side=${atOpen.side} data-align=${atOpen.align}`);
  assert('A3', 'content fully on screen at 800x600', fits, `rect=${r.left.toFixed(1)},${r.top.toFixed(1)} ${r.width}x${r.height} vp=${vp.width}x${vp.height}`);
  assert('A4', 'requested content size preserved (240x180)', Math.round(r.width) === 240 && Math.round(r.height) === 180, `${r.width}x${r.height}`);
  assert('A5', 'data-align=start', atOpen.align === 'start', `data-align=${atOpen.align}`);
  assert('A6', 'wrapper uses fixed/absolute position plus transform', !!atOpen.wrapper && ['fixed', 'absolute'].includes(atOpen.wrapper.computed.position) && atOpen.wrapper.computed.transform !== 'none', atOpen.wrapper ? `position=${atOpen.wrapper.computed.position} transform=${atOpen.wrapper.computed.transform}` : 'no wrapper');
  assert('A7', '--radix-popover-content-available-height is written and > 0', (() => { const v = atOpen.computedVars['--radix-popover-content-available-height']; return v ? parseFloat(v) > 0 : false; })(), atOpen.computedVars['--radix-popover-content-available-height']);
  assert('A8', 'non-modal popover does not scroll-lock the body or aria-hide siblings', atOpen.ariaHidden.length === 0 && !atOpen.bodyStyle && !('data-scroll-locked' in atOpen.bodyAttrs), `ariaHidden=${JSON.stringify(atOpen.ariaHidden)} bodyStyle=${atOpen.bodyStyle} scrollLocked=${'data-scroll-locked' in atOpen.bodyAttrs}`);

  /* resize while open */
  await page.setViewportSize({ width: 400, height: 300 });
  await settle(page, 200);
  const afterResize = await page.evaluate(() => window.__state());
  log('A.4 state after resize to 400x300 (still open)', afterResize);
  const rr = afterResize.contentRect;
  const vp2 = afterResize.viewport;
  assert('A9', 'after resize to 400x300 content is still fully on screen', !!rr && rr.left >= 0 && rr.top >= 0 && rr.right <= vp2.width && rr.bottom <= vp2.height, rr ? `rect=${rr.left.toFixed(1)},${rr.top.toFixed(1)} ${rr.width}x${rr.height} vp=${vp2.width}x${vp2.height} side=${afterResize.side}` : 'no content');
  assert('A10', 'content remains open across a window resize', afterResize.contentPresent === true, `present=${afterResize.contentPresent}`);

  /* tab walk while open (does keyboard focus leave?) */
  const tabSeq = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    await settle(page, 60);
    const s = await page.evaluate(() => ({ active: window.__describeActive(), open: !!document.querySelector('#content') }));
    tabSeq.push(s);
    if (!s.open) break;
  }
  log('A.5 Tab sequence while open (8x Tab)', tabSeq);
  assert(
    'A11',
    'Tab cycles inside the open popover content (keyboard focus cannot leave it)',
    tabSeq.every((s) => s.open && s.active && s.active.inContent),
    `seq=${tabSeq.map((s) => short(s.active)).join(' -> ')} openAtEnd=${tabSeq[tabSeq.length - 1].open}`,
  );

  log('A.6 console messages', console_.filter((m) => m.type !== 'log'));
  assert('A12', 'no page errors during probe A', console_.every((m) => m.type !== 'pageerror'), JSON.stringify(console_.filter((m) => m.type === 'pageerror')));

  await ctx.close();
}

/* ------------------------------------------------------------------ probe B */

async function probeB(browser) {
  section('PROBE B — focus and dismissal');
  const { ctx, page, console_ } = await newPage(browser);
  await goto(page, '?mode=focus');

  const before = await page.evaluate(() => window.__describeActive());
  log('B.0 active element before open', before);

  /* open, then Escape */
  await page.click('#trigger');
  await waitOpen(page);
  const opened = await page.evaluate(() => window.__state());
  log('B.1 state after open', opened);

  await page.keyboard.press('Escape');
  const escapeClosed = await waitGone(page);
  await settle(page, 60);
  const afterEscape = await page.evaluate(() => window.__state());
  log('B.2 state after Escape', afterEscape);

  /* reopen, outside press */
  await page.click('#trigger');
  await waitOpen(page);
  await page.click('#outside', { force: true });
  const outsideClosed = await waitGone(page);
  await settle(page, 60);
  const afterOutside = await page.evaluate(() => window.__state());
  log('B.3 state after outside press on #outside', afterOutside);

  /* reopen, second trigger press */
  await page.click('#trigger');
  await waitOpen(page);
  await page.click('#trigger');
  const secondClosed = await waitGone(page);
  await settle(page, 60);
  const afterSecond = await page.evaluate(() => window.__state());
  log('B.4 state after second trigger press', afterSecond);

  /* reopen, tab out from inside the content */
  await page.click('#trigger');
  await waitOpen(page);
  await page.click('#inside-input');
  const tabSteps = [];
  for (let i = 0; i < 6; i++) {
    const activeBeforeTab = await page.evaluate(() => window.__describeActive());
    await page.keyboard.press('Tab');
    await settle(page, 80);
    const s = await page.evaluate(() => ({ active: window.__describeActive(), open: !!document.querySelector('#content') }));
    tabSteps.push({ from: short(activeBeforeTab), to: short(s.active), toInContent: !!(s.active && s.active.inContent), open: s.open });
    if (!s.open) break;
  }
  const afterTab = await page.evaluate(() => window.__state());
  log('B.5 Tab-out steps (6x Tab from inside the content)', tabSteps);
  log('B.6 state after tab walk', afterTab);

  /* keyboard cannot leave -> try the focus-out path programmatically */
  const stillOpen = await page.evaluate(() => !!document.querySelector('#content'));
  let programmatic = null;
  if (stillOpen) {
    await page.evaluate(() => document.querySelector('#before').focus());
    await settle(page, 200);
    programmatic = await page.evaluate(() => ({ active: window.__describeActive(), open: !!document.querySelector('#content') }));
    log('B.6b state after programmatically focusing #before (outside)', programmatic);
  }

  /* plain content with no focusable children */
  const plain = await newPage(browser);
  await goto(plain.page, '?mode=plain');
  await plain.page.click('#trigger');
  await waitOpen(plain.page);
  const plainOpen = await plain.page.evaluate(() => window.__state());
  log('B.7 plain content (no focusable children) at open', { active: plainOpen.active, contentRect: plainOpen.contentRect, side: plainOpen.side });
  const plainTabs = [];
  for (let i = 0; i < 3; i++) {
    await plain.page.keyboard.press('Tab');
    await settle(plain.page, 100);
    plainTabs.push(await plain.page.evaluate(() => ({ active: window.__describeActive(), open: !!document.querySelector('#content') })));
    if (!plainTabs[plainTabs.length - 1].open) break;
  }
  log('B.8 plain content Tab sequence', plainTabs);

  assert('B1', 'focus is on body before open (nothing pre-focused)', !!before && before.isBody, short(before));
  assert('B2', 'opening moves focus into the popover content', !!(opened.active && opened.active.inContent), short(opened.active));
  assert('B3', 'Escape closes the popover', escapeClosed, `closed=${escapeClosed}`);
  assert('B4', 'Escape returns focus to the trigger', afterEscape.active && afterEscape.active.id === 'trigger', short(afterEscape.active));
  assert('B5', 'after Escape trigger data-state=closed and aria-expanded=false', afterEscape.trigger.dataState === 'closed' && afterEscape.trigger.ariaExpanded === 'false', JSON.stringify(afterEscape.trigger));
  assert('B6', 'outside press closes the popover', outsideClosed, `closed=${outsideClosed}`);
  assert('B7', 'outside press does NOT return focus to the trigger', afterOutside.active && afterOutside.active.id !== 'trigger', short(afterOutside.active));
  assert('B8', 'second trigger press closes the popover', secondClosed, `closed=${secondClosed}`);
  assert('B9', 'second trigger press returns focus to the trigger', afterSecond.active && afterSecond.active.id === 'trigger', short(afterSecond.active));
  assert('B10', 'Tab from inside the content keeps focus inside the content (no tab-out)', tabSteps.length > 0 && tabSteps.every((s) => s.open && s.toInContent), JSON.stringify(tabSteps));
  assert('B11', 'focus is still inside the content after the tab walk', !!(afterTab.active && afterTab.active.inContent), short(afterTab.active));
  assert('B17', 'programmatic focus outside the content dismisses the popover (focus-out path)', !!(programmatic && programmatic.open === false), programmatic ? `open=${programmatic.open} active=${short(programmatic.active)}` : 'not attempted (content already closed)');
  assert('B18', 'with no focusable content, Tab is swallowed and focus stays on the content', plainTabs.every((t) => t.open && t.active && t.active.id === 'content'), JSON.stringify(plainTabs.map((t) => ({ active: short(t.active), open: t.open }))));
  assert('B19', 'plain content popover stays open across Tab presses (Tab cannot dismiss it)', plainTabs.length > 0 && plainTabs.every((t) => t.open === true), JSON.stringify(plainTabs.map((t) => ({ active: short(t.active), open: t.open }))));
  log('B.9 plain-content console messages', plain.console_.filter((m) => m.type !== 'log'));
  await plain.ctx.close();
  assert('B12', 'non-modal popover leaves page siblings non-inert (no aria-hidden/inert)', afterEscape.ariaHidden.length === 0 && afterEscape.inertAttrs.length === 0, `ariaHidden=${JSON.stringify(afterEscape.ariaHidden)} inert=${JSON.stringify(afterEscape.inertAttrs)}`);
  assert('B13', 'two data-radix-focus-guard spans exist while the popover is open', opened.guards.length === 2, `guards=${opened.guards.length}`);
  log('B.7 focus guard elements while open', opened.guards);

  /* modal variant */
  const modal = await newPage(browser);
  await goto(modal.page, '?mode=focus&modal=1');
  await modal.page.click('#trigger');
  await waitOpen(modal.page);
  const modalOpen = await modal.page.evaluate(() => window.__state());
  log('B.8 modal popover state while open', modalOpen);
  assert('B14', 'modal popover aria-hides or inerts page siblings', modalOpen.ariaHidden.length > 0 || modalOpen.inertAttrs.length > 0, `ariaHidden=${JSON.stringify(modalOpen.ariaHidden)} inert=${JSON.stringify(modalOpen.inertAttrs)}`);
  assert('B15', 'modal popover locks body scroll', !!(modalOpen.bodyStyle || 'data-scroll-locked' in modalOpen.bodyAttrs || modalOpen.headStyleCount > 0), `bodyStyle=${modalOpen.bodyStyle} attrs=${JSON.stringify(modalOpen.bodyAttrs)} headStyles=${modalOpen.headStyleCount}`);
  await modal.ctx.close();

  log('B.9 console messages', console_.filter((m) => m.type !== 'log'));
  assert('B16', 'no page errors during probe B', console_.every((m) => m.type !== 'pageerror'), JSON.stringify(console_.filter((m) => m.type === 'pageerror')));

  await ctx.close();
}

/* ------------------------------------------------------------------ probe C */

async function probeC(browser) {
  section('PROBE C — Select on touch (hasTouch, isMobile)');

  /* C.1 tap flow inside a form */
  const tapCtx = await browser.newContext({ viewport: { width: 400, height: 700 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await tapCtx.addInitScript(INIT);
  const page = await tapCtx.newPage();
  const console_ = [];
  page.on('console', (m) => console_.push({ type: m.type(), text: m.text() }));
  page.on('pageerror', (e) => console_.push({ type: 'pageerror', text: String(e) }));
  await goto(page, '?mode=select');

  const initial = await page.evaluate(() => window.__selectState());
  log('C.0 select state before interaction (inside <form>, name="fruit")', initial);

  await page.tap('#trigger');
  await page.waitForSelector('#content[data-state="open"]', { timeout: 4000 });
  await settle(page, 150);
  const tapOpen = await page.evaluate(() => window.__selectState());
  log('C.1 after page.tap(trigger)', tapOpen);

  await page.tap('#item-cherry');
  await settle(page, 200);
  const tapSelected = await page.evaluate(() => window.__selectState());
  log('C.2 after page.tap(#item-cherry)', tapSelected);

  assert('C1', 'tapping the trigger opens the select on a touch context', tapOpen.open === true, `open=${tapOpen.open} state=${tapOpen.contentState}`);
  assert('C2', 'tapping an item closes the select and commits the value', tapSelected.open === false && tapSelected.value === 'cherry', `open=${tapSelected.open} value=${JSON.stringify(tapSelected.value)} triggerText=${JSON.stringify(tapSelected.triggerText)}`);
  assert('C3', 'a hidden native <select> exists when the select is inside a <form>', initial.selects.length > 0, `selects=${initial.selects.length} ${JSON.stringify(initial.selects.map((s) => ({ attrs: s.attrs, form: s.form, value: s.value, options: s.options.length })))}`);
  assert('C4', 'the hidden native select participates in FormData under its name', initial.formData && initial.formData.fruit === '', JSON.stringify(initial.formData));
  assert('C5', 'the hidden native select is aria-hidden and tabindex=-1', initial.selects.length > 0 && initial.selects[0].attrs['aria-hidden'] === 'true' && initial.selects[0].attrs.tabindex === '-1', JSON.stringify(initial.selects[0] ? { ariaHidden: initial.selects[0].attrs['aria-hidden'], tabindex: initial.selects[0].attrs.tabindex, style: initial.selects[0].styleAttr } : null));
  assert('C6', 'select content is portalled to a body-level wrapper', tapOpen.chain.length > 2 && tapOpen.chain[tapOpen.chain.length - 1].tag === 'body', tapOpen.chain.map((c) => c.tag + (c.id ? '#' + c.id : '')).join(' > '));
  assert('C7', 'select scroll-locks the body while open (RemoveScroll)', tapOpen.headStyleCount > initial.headStyleCount || JSON.stringify(tapOpen.bodyAttrs) !== JSON.stringify(initial.bodyAttrs), `bodyAttrs=${JSON.stringify(tapOpen.bodyAttrs)} headStyleCount=${initial.headStyleCount}->${tapOpen.headStyleCount}`);
  assert('C8', 'select marks page siblings aria-hidden while open', tapOpen.ariaHidden.length > 0, JSON.stringify(tapOpen.ariaHidden));
  assert('C9', 'tapping an item does not produce console warnings or errors', console_.every((m) => m.type !== 'warning' && m.type !== 'error' && m.type !== 'pageerror'), JSON.stringify(console_));
  assert('C10', 'after selection focus is on the trigger', tapSelected.active && tapSelected.active.id === 'trigger', short(tapSelected.active));

  /* C.2 keyboard flow */
  const kb = await newPage(browser, { viewport: { width: 400, height: 700 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  await goto(kb.page, '?mode=select');
  await kb.page.focus('#trigger');
  await kb.page.keyboard.press('Enter');
  await kb.page.waitForSelector('#content[data-state="open"]', { timeout: 4000 });
  await settle(kb.page, 120);
  const kbOpen = await kb.page.evaluate(() => window.__selectState());
  log('C.3 keyboard: after Enter on trigger', kbOpen);

  await kb.page.keyboard.type('re', { delay: 40 });
  await settle(kb.page, 200);
  const kbTyped = await kb.page.evaluate(() => window.__selectState());
  log('C.4 keyboard: after typing "re"', kbTyped);

  await kb.page.keyboard.press('Enter');
  await settle(kb.page, 200);
  const kbSelected = await kb.page.evaluate(() => window.__selectState());
  log('C.5 keyboard: after Enter to commit', kbSelected);

  assert('C11', 'Enter on the trigger opens the select', kbOpen.open === true, `open=${kbOpen.open} state=${kbOpen.contentState} active=${short(kbOpen.active)}`);
  assert('C12', 'typeahead "re" highlights Redwood (data-highlighted)', !!(kbTyped.highlighted && kbTyped.highlighted.text === 'Redwood'), `highlighted=${JSON.stringify(kbTyped.highlighted && kbTyped.highlighted.text)} activedescendant=${JSON.stringify(kbTyped.activedescendant)} active=${short(kbTyped.active)}`);
  assert('C13', 'Select uses real DOM focus on the item, not aria-activedescendant', kbTyped.activedescendant === null && !!kbTyped.active && kbTyped.active.inContent, `activedescendant=${JSON.stringify(kbTyped.activedescendant)} active=${short(kbTyped.active)}`);
  assert('C14', 'Enter commits the highlighted item and closes', kbSelected.open === false && kbSelected.value === 'redwood', `open=${kbSelected.open} value=${JSON.stringify(kbSelected.value)}`);
  assert('C15', 'focus returns to the trigger after keyboard commit', kbSelected.active && kbSelected.active.id === 'trigger', short(kbSelected.active));

  /* C.3 hidden select outside a form */
  const noForm = await newPage(browser);
  await goto(noForm.page, '?mode=select-noform');
  const noFormState = await noForm.page.evaluate(() => window.__selectState());
  log('C.6 select outside a <form>', noFormState);
  assert('C16', 'outside a <form> no hidden native select is rendered', noFormState.selects.length === 0, `selects=${noFormState.selects.length}`);

  /* C.4 without Portal */
  const noPortal = await newPage(browser, { viewport: { width: 400, height: 700 }, hasTouch: true, isMobile: true });
  await goto(noPortal.page, '?mode=select-noportal');
  await noPortal.page.tap('#trigger');
  await noPortal.page.waitForSelector('#content[data-state="open"]', { timeout: 4000 });
  await settle(noPortal.page, 150);
  const noPortalOpen = await noPortal.page.evaluate(() => window.__selectState());
  log('C.7 select without <Select.Portal>', noPortalOpen);
  log('C.8 console messages for the whole probe', console_.concat(kb.console_, noPortal.console_).filter((m) => m.type !== 'log'));
  assert('C17', 'without <Select.Portal> the content is not a body-level child', noPortalOpen.chain.length > 0 && noPortalOpen.chain[1] && noPortalOpen.chain[1].tag !== 'body', noPortalOpen.chain.map((c) => c.tag + (c.id ? '#' + c.id : '')).join(' > '));
  assert('C18', 'without <Select.Portal> the select still opens (portal optional, not required)', noPortalOpen.open === true, `open=${noPortalOpen.open}`);
  assert('C19', 'no page errors during probe C', console_.concat(kb.console_, noPortal.console_).every((m) => m.type !== 'pageerror'), JSON.stringify(console_.concat(kb.console_, noPortal.console_).filter((m) => m.type === 'pageerror')));

  await tapCtx.close();
  await kb.ctx.close();
  await noPortal.ctx.close();
}

/* ------------------------------------------------------------------ probe D */

function buildLib(config, outDir, name) {
  const vite = path.join(DIR, 'node_modules', '.bin', 'vite');
  const stdout = execFileSync(vite, ['build', '--config', config], { cwd: DIR, encoding: 'utf8' });
  console.log(`\n--- vite build ${name} ---\n${stdout.trim()}`);
  const jsFiles = execSync(`ls -1 ${outDir}/*.js`, { cwd: DIR, encoding: 'utf8' }).trim().split('\n');
  const modules = JSON.parse(readFileSync(path.join(DIR, outDir, `modules-${name}.json`), 'utf8'));
  const rows = jsFiles.map((f) => {
    const buf = readFileSync(path.join(DIR, f));
    return { file: path.basename(f), raw: buf.length, gzip: gzipSync(buf, { level: 9 }).length };
  });
  return { rows, modules };
}

function duSizes(paths) {
  const present = paths.filter((p) => existsSync(path.join(DIR, p)));
  if (!present.length) return [];
  const out = execSync(`du -sh ${present.join(' ')}`, { cwd: DIR, encoding: 'utf8' }).trim();
  return out.split('\n').map((line) => {
    const [size, ...rest] = line.split('\t');
    return { size, path: rest.join('\t') };
  });
}

async function probeD() {
  section('PROBE D — bundle cost (separate Vite library builds, React external, minified)');
  log('D.0 build settings', {
    vite: '8.4.2 (rolldown)',
    minifier: "oxc (Vite 8 default; `minify: 'esbuild'` now requires esbuild installed separately)",
    format: 'es',
    target: 'es2020',
    external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'],
    gzip: 'node:zlib gzipSync level 9',
  });

  const pop = buildLib('vite.lib-popover.config.js', 'dist-popover', 'popover');
  log('D.1 popover entry: export { Popover, PopoverTrigger, PopoverContent }', pop.rows);
  log('D.1 popover build modules', pop.modules.map((m) => ({ id: m.id.replace(DIR + '/', ''), bytes: m.renderedLength })));

  const sel = buildLib('vite.lib-select.config.js', 'dist-select', 'select');
  log('D.2 select entry: full component family', sel.rows);
  log('D.2 select build modules', sel.modules.map((m) => ({ id: m.id.replace(DIR + '/', ''), bytes: m.renderedLength })));

  const pkgOf = (id) => {
    if (id.startsWith('\0')) return '(oxc runtime helpers)';
    const m = id.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/);
    return m ? m[1] : id.startsWith(DIR) ? '(local)' : '(unknown)';
  };
  const group = (mods) => {
    const acc = {};
    for (const m of mods) {
      if (m.renderedLength === 0) continue;
      const p = pkgOf(m.id);
      acc[p] = (acc[p] || 0) + m.renderedLength;
    }
    return Object.fromEntries(Object.entries(acc).sort((a, b) => b[1] - a[1]));
  };
  const popPkgs = group(pop.modules);
  const selPkgs = group(sel.modules);
  log('D.3 popover bundle: bytes per package', popPkgs);
  log('D.4 select bundle: bytes per package', selPkgs);

  /* supplementary (not part of the requested two builds): portal included,
     because PopoverContent without PopoverPortal renders in place */
  const popP = buildLib('vite.lib-popover-portal.config.js', 'dist-popover-portal', 'popover-portal');
  const popPPkgs = group(popP.modules);
  log('D.4b supplementary: popover + PopoverPortal', { rows: popP.rows, bytesPerPackage: popPPkgs });

  const floating = (pkgs) => Object.keys(pkgs).filter((p) => p.startsWith('@floating-ui/'));
  const popFloating = floating(popPkgs);
  const selFloating = floating(selPkgs);
  assert('D1', 'popover build emits a single minified JS file', pop.rows.length === 1, JSON.stringify(pop.rows));
  assert('D2', 'popover bundle inlines @floating-ui packages', popFloating.length > 0, popFloating.join(', '));
  assert('D3', 'popover bundle keeps react/react-dom external', !Object.keys(popPkgs).some((p) => p === 'react' || p === 'react-dom' || p === 'scheduler'), JSON.stringify(Object.keys(popPkgs)));
  assert('D4', 'select build emits a single minified JS file', sel.rows.length === 1, JSON.stringify(sel.rows));
  assert('D5', 'select bundle inlines @floating-ui packages', selFloating.length > 0, selFloating.join(', '));
  assert('D6', 'select bundle keeps react/react-dom external', !Object.keys(selPkgs).some((p) => p === 'react' || p === 'react-dom' || p === 'scheduler'), JSON.stringify(Object.keys(selPkgs)));

  /* installed sizes */
  const du = duSizes([
    'node_modules/@radix-ui/react-popover',
    'node_modules/@radix-ui/react-popper',
    'node_modules/@radix-ui/react-select',
    'node_modules/@floating-ui/core',
    'node_modules/@floating-ui/dom',
    'node_modules/@floating-ui/react-dom',
    'node_modules/@floating-ui/utils',
    'node_modules/react-remove-scroll',
    'node_modules/react-remove-scroll-bar',
    'node_modules/aria-hidden',
  ]);
  log('D.7 du -sh installed packages', du);

  /* dependency tree */
  let treeRaw = '';
  try {
    treeRaw = execSync('npm ls --omit=dev --all --json', { cwd: DIR, encoding: 'utf8' });
  } catch (e) {
    treeRaw = e.stdout || '{}';
  }
  const tree = JSON.parse(treeRaw);
  const minDepth = new Map();
  let maxDepth = 0;
  let edges = 0;
  const walk = (node, depth) => {
    edges += 1;
    maxDepth = Math.max(maxDepth, depth);
    if (node.dependencies) {
      for (const [name, child] of Object.entries(node.dependencies)) {
        const key = `${name}@${child.version ?? '?'}`;
        if (!minDepth.has(key) || minDepth.get(key) > depth + 1) minDepth.set(key, depth + 1);
        walk(child, depth + 1);
      }
    }
  };
  walk(tree, 0);
  const depths = [...minDepth.values()];
  const treeStats = {
    scope: 'production only (npm ls --omit=dev --all --json)',
    uniquePackages: minDepth.size,
    treeEdges: edges,
    maxDepth,
    depth1: depths.filter((d) => d === 1).length,
    depth2: depths.filter((d) => d === 2).length,
    depthLe2: depths.filter((d) => d <= 2).length,
    uniqueDepth2: [...minDepth.entries()].filter(([, d]) => d <= 2).map(([k, d]) => `${k} (depth ${d})`).sort(),
  };
  log('D.8 full production dependency tree stats', treeStats);

  /* per-radix-package subtrees, resolved from installed package.json files
     (npm ls --all flattens deduped nodes and drops their children) */
  const pkgJson = (name) => {
    const candidates = [
      path.join(DIR, 'node_modules', name, 'package.json'),
      path.join(DIR, 'node_modules', name.replace('/', '+'), 'package.json'),
    ];
    for (const c of candidates) if (existsSync(c)) return JSON.parse(readFileSync(c, 'utf8'));
    return null;
  };
  const subtreeFromDisk = (rootName) => {
    const seen = new Map();
    let deepest = 0;
    const rec = (name, depth) => {
      deepest = Math.max(deepest, depth);
      const pj = pkgJson(name);
      const deps = pj ? Object.keys(pj.dependencies || {}) : [];
      for (const dep of deps) {
        const version = (pkgJson(dep) || {}).version ?? '?';
        const key = `${dep}@${version}`;
        if (!seen.has(key) || seen.get(key) > depth + 1) seen.set(key, depth + 1);
        rec(dep, depth + 1);
      }
    };
    rec(rootName, 0);
    const ds = [...seen.values()];
    return {
      rootName,
      uniqueTransitive: seen.size,
      maxDepth: deepest,
      depth1: ds.filter((d) => d === 1).length,
      depth2: ds.filter((d) => d === 2).length,
      depthLe2: ds.filter((d) => d <= 2).length,
      floatingUi: [...seen.keys()].filter((k) => k.startsWith('@floating-ui/')).sort(),
      packagesWithin2: [...seen.entries()].filter(([, d]) => d <= 2).map(([k, d]) => `${k} (depth ${d})`).sort(),
      all: [...seen.keys()].sort(),
    };
  };
  const popTree = subtreeFromDisk('@radix-ui/react-popover');
  const selTree = subtreeFromDisk('@radix-ui/react-select');
  const union = new Set([...popTree.all, ...selTree.all]);
  log('D.9 @radix-ui/react-popover transitive subtree (from installed package.json)', popTree);
  log('D.10 @radix-ui/react-select transitive subtree (from installed package.json)', selTree);
  log('D.11 union of both subtrees', { uniquePackages: union.size, packages: [...union].sort() });

  const npmLs = execSync('npm ls --depth=0', { cwd: DIR, encoding: 'utf8' });
  console.log('\n--- D.11 npm ls --depth=0 (verbatim) ---');
  console.log(npmLs.trimEnd());

  assert('D7', 'popover+select install pulls in @floating-ui packages', du.filter((d) => d.path.includes('@floating-ui')).length >= 3, JSON.stringify(du.filter((d) => d.path.includes('@floating-ui')).map((d) => d.path + ' ' + d.size)));
  assert('D8', 'production dependency tree measured at depth 1 and 2', treeStats.depth1 > 0 && treeStats.depth2 >= 0, `depth1=${treeStats.depth1} depth2=${treeStats.depth2} unique=${treeStats.uniquePackages} maxDepth=${treeStats.maxDepth}`);
  assert('D9', 'radix packages resolve to the versions reported by npm ls', /@radix-ui\/react-popover@1\.3\.4/.test(npmLs) && /@radix-ui\/react-select@2\.4\.4/.test(npmLs) && /react@19\.3\.1/.test(npmLs), npmLs.split('\n').filter((l) => l.includes('@radix-ui') || l.includes('react@')).join(' | '));
}

/* ---------------------------------------------------------------------- main */

async function main() {
  try {
    const res = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`status ${res.status}`);
  } catch (e) {
    console.error(`FATAL: fixture server not reachable at ${BASE} (${e.message})`);
    process.exit(2);
  }
  if (!existsSync(CHROME)) {
    console.error(`FATAL: Chrome not found at ${CHROME}`);
    process.exit(2);
  }

  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  console.log(`Chrome: ${browser.version()}`);

  try {
    await probeA(browser);
    await probeB(browser);
    await probeC(browser);
  } finally {
    await browser.close();
  }
  await probeD();

  const failed = checks.filter((c) => !c.pass);
  section('SUMMARY');
  for (const c of checks) console.log(`${c.pass ? 'PASS' : 'FAIL'} ${c.id} ${c.name}`);
  console.log(`\n${checks.length - failed.length} passed, ${failed.length} failed, ${checks.length} total`);
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((e) => {
  console.error('PROBE CRASHED:', e);
  process.exit(1);
});
