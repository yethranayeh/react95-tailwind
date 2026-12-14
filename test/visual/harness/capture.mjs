// The capture rig: builds both sides, serves them from one origin in two iframes,
// switches theme and stage, and screenshots each case cell on both sides.
//
// One stage at a time is rendered into the same 800x600 document (the design requires
// each iframe to be exactly 800x600 CSS pixels, so stacking both stages would make the
// document 800x1200 and introduce scrolling).
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { chromium } from 'playwright';
import { COMPARISON_THEMES, PIXEL_THEMES } from '../themes.mjs';
import { STAGES, casesFor } from '../cases.mjs';
import { buildAll, outRoot, visualRoot } from './build.mjs';
import { startServer } from './server.mjs';

const SIDES = ['reference', 'fork'];
const SUBJECT = '[data-subject]';
const VIEWPORT = { width: 1620, height: 640 };

const caseSelector = (id) => `[data-case="${id}"]`;
const caseSubjectSelector = (id) => `${caseSelector(id)} ${SUBJECT}`;

function normaliseFamily(value) {
  return value.replaceAll(/["']/g, '').trim().toLowerCase();
}

async function openFrames(page) {
  const sides = {};
  for (const side of SIDES) {
    const frame = page.frame({ name: side });
    if (!frame) {
      throw new Error(`iframe "${side}" was not found on the harness page`);
    }
    sides[side] = {
      name: side,
      frame,
      root: page.frameLocator(`iframe[name="${side}"]`),
    };
  }
  return sides;
}

export async function withSession(run, { build = undefined } = {}) {
  const built = build ?? buildAll();
  const server = await startServer({ forkCss: built.forkCss });
  // Freeze animated images to their first frame on both sides. The reference Hourglass
  // renders an animated GIF even under prefers-reduced-motion, so without this it is not
  // a deterministic pixel oracle.
  const browser = await chromium.launch({ args: ['--blink-settings=imageAnimationPolicy=2'] });
  try {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
      colorScheme: 'light',
    });
    const page = await context.newPage();
    await page.goto(server.url, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelectorAll('iframe').length === 2);
    const sides = await openFrames(page);
    return await run({ build: built, page, context, sides });
  } finally {
    await browser.close().catch(() => {});
    await server.close().catch(() => {});
  }
}

export async function waitForReady(side) {
  await side.frame.waitForFunction(() => Boolean(window.__visualReady && window.__visual));
  await side.frame.evaluate(() => window.__visualReady);
}

export async function readFontState(side) {
  // The fixture text uses weight 400 only, so the bold face is declared but never
  // requested by layout. Load both faces explicitly before asking `check()`: an
  // undeclared or broken face still fails (load() returns nothing and check() stays
  // false), so the gate keeps its purpose -- a missing face cannot hide as a pixel
  // difference.
  await side.frame.evaluate(async () => {
    await Promise.all([
      document.fonts.load('400 16px ms_sans_serif'),
      document.fonts.load('bold 16px ms_sans_serif'),
    ]);
    await document.fonts.ready;
  });
  return side.frame.evaluate(() => ({
    regular: document.fonts.check('400 16px ms_sans_serif'),
    bold: document.fonts.check('bold 16px ms_sans_serif'),
    family: getComputedStyle(document.body).fontFamily,
  }));
}

export async function assertFonts(side) {
  const font = await readFontState(side);
  const family = normaliseFamily(font.family);
  if (!font.regular) throw new Error(`${side.name}: ms_sans_serif 400 is not loaded`);
  if (!font.bold) throw new Error(`${side.name}: ms_sans_serif bold is not loaded`);
  if (!family.startsWith('ms_sans_serif')) {
    throw new Error(`${side.name}: body font-family is "${font.family}", expected it to start with ms_sans_serif`);
  }
}

export async function applyTheme(sides, name) {
  for (const side of SIDES) {
    await sides[side].frame.evaluate((theme) => window.__visual.setTheme(theme), name);
  }
  for (const side of SIDES) {
    await sides[side].frame.waitForFunction(
      (theme) => document.documentElement.dataset.visualTheme === theme,
      name
    );
  }
}

export async function applyStage(sides, stage) {
  for (const side of SIDES) {
    await sides[side].frame.evaluate((name) => window.__visual.setStage(name), stage);
  }
  for (const side of SIDES) {
    await sides[side].frame.waitForFunction(
      (name) => document.documentElement.dataset.visualStage === name,
      stage
    );
  }
}

export async function readCaseIds(side) {
  return side.frame.evaluate(() =>
    [...document.querySelectorAll('[data-case]')].map((element) => element.getAttribute('data-case'))
  );
}

export function assertCaseIds(side, expected) {
  return readCaseIds(side).then((actual) => {
    const missing = expected.filter((id) => !actual.includes(id));
    const extra = actual.filter((id) => !expected.includes(id));
    if (missing.length > 0 || extra.length > 0) {
      throw new Error(
        `${side.name}: case cells differ from the case list (missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'})`
      );
    }
    if (actual.length !== expected.length) {
      throw new Error(`${side.name}: ${actual.length} case cells, expected ${expected.length}`);
    }
    const ordered = expected.every((id, index) => actual[index] === id);
    if (!ordered) {
      throw new Error(`${side.name}: case cells are not in case-list order (${actual.join(', ')})`);
    }
    return actual;
  });
}

// Focus is per document: focusing the other iframe blurs this one. So each side is
// focused, measured and screenshotted on its own, while its document still has focus.
export async function focusCase(side, id) {
  const subject = side.root.locator(caseSubjectSelector(id));
  await subject.focus();
  const state = await side.frame.evaluate((caseId) => {
    const element = document.querySelector(`[data-case="${caseId}"] [data-subject]`);
    if (!element) throw new Error(`no subject in ${caseId}`);
    return {
      focusVisible: element.matches(':focus-visible'),
      active: document.activeElement === element,
      documentFocused: document.hasFocus(),
    };
  }, id);
  return state;
}

export async function blurCase(side, id) {
  await side.root.locator(caseSubjectSelector(id)).blur();
}

async function writeCapture(root, key, buffer) {
  // key is `<theme>/<side>/<id>.png`
  const file = path.join(root, ...key.split('/'));
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, buffer);
}

export async function captureAll(sides) {
  const captureRoot = path.join(outRoot, 'capture');
  const buffers = {};
  const focus = {};

  for (const side of SIDES) {
    await waitForReady(sides[side]);
    await assertFonts(sides[side]);
  }

  for (const stage of STAGES) {
    const stageCases = casesFor(stage);
    const expected = stageCases.map((entry) => entry.id);
    await applyStage(sides, stage);
    for (const side of SIDES) {
      await assertCaseIds(sides[side], expected);
    }

    for (const theme of PIXEL_THEMES) {
      await applyTheme(sides, theme);
      for (const entry of stageCases) {
        for (const sideName of SIDES) {
          const side = sides[sideName];
          if (entry.focus) {
            focus[`${theme}/${side.name}/${entry.id}.png`] = await focusCase(side, entry.id);
          }
          const key = `${theme}/${side.name}/${entry.id}.png`;
          const buffer = await side.root.locator(caseSelector(entry.id)).screenshot();
          buffers[key] = buffer;
          await writeCapture(captureRoot, key, buffer);
          if (entry.focus) {
            await blurCase(side, entry.id);
          }
        }
      }
    }
  }

  return { buffers, focus, captureRoot };
}

export async function capture(options = {}) {
  return withSession(({ sides, build }) => captureAll(sides).then((result) => ({ ...result, build })), options);
}

// ---------------------------------------------------------------------------
// Smoke checks: facts about the reference (recorded from the published 4.0.0) and
// about the fork's CSS actually reaching the browser.

export async function readStyles(side, id) {
  return side.frame.evaluate((caseId) => {
    const element = document.querySelector(`[data-case="${caseId}"] [data-subject]`);
    if (!element) return null;
    const style = getComputedStyle(element);
    const before = getComputedStyle(element, '::before');
    const after = getComputedStyle(element, '::after');
    const rect = element.getBoundingClientRect();
    return {
      tag: element.tagName.toLowerCase(),
      type: element.getAttribute('type'),
      display: style.display,
      boxSizing: style.boxSizing,
      borderTopWidth: style.borderTopWidth,
      borderTopColor: style.borderTopColor,
      backgroundColor: style.backgroundColor,
      fontSize: style.fontSize,
      paddingLeft: style.paddingLeft,
      before: { borderTopWidth: before.borderTopWidth, borderTopColor: before.borderTopColor },
      after: { outlineStyle: after.outlineStyle },
      rect: { width: rect.width, height: rect.height },
    };
  }, id);
}

export function distinctColours(buffer) {
  const png = PNG.sync.read(buffer);
  const colours = new Set();
  for (let offset = 0; offset < png.data.length; offset += 4) {
    colours.add(png.data.readUInt32BE(offset));
  }
  return colours.size;
}

function expectEqual(label, actual, expected) {
  if (actual !== expected) {
    throw new Error(`${label} is ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
  }
  return `= ${JSON.stringify(expected)}`;
}

function expectTrue(label, value) {
  if (!value) throw new Error(`${label} is false`);
  return '= true';
}

async function runSmoke() {
  const results = [];
  const check = (label, fn) => {
    return (async () => {
      try {
        const detail = await fn();
        results.push({ label, ok: true });
        console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`);
      } catch (error) {
        results.push({ label, ok: false });
        console.log(`FAIL ${label}: ${error.message}`);
      }
    })();
  };

  let sessionError = null;
  try {
    await withSession(async ({ sides }) => {
      const { buffers } = await captureAll(sides);
      const reference = sides.reference;
      const fork = sides.fork;

      await applyStage(sides, 'frame');
      await applyTheme(sides, 'original');

      await check('reference frame-window display is inline-block', async () =>
        expectEqual('display', (await readStyles(reference, 'frame-window')).display, 'inline-block')
      );
      await check('reference frame-window border-top-width is 2px', async () =>
        expectEqual('border-top-width', (await readStyles(reference, 'frame-window')).borderTopWidth, '2px')
      );
      await check('reference frame-window border-top-color is rgb(223, 223, 223)', async () =>
        expectEqual('border-top-color', (await readStyles(reference, 'frame-window')).borderTopColor, 'rgb(223, 223, 223)')
      );
      await check('reference frame-window background-color is rgb(198, 198, 198)', async () =>
        expectEqual('background-color', (await readStyles(reference, 'frame-window')).backgroundColor, 'rgb(198, 198, 198)')
      );
      await check('reference frame-window font-size is 16px', async () =>
        expectEqual('font-size', (await readStyles(reference, 'frame-window')).fontSize, '16px')
      );
      await check('reference frame-window box-sizing is border-box', async () =>
        expectEqual('box-sizing', (await readStyles(reference, 'frame-window')).boxSizing, 'border-box')
      );

      await check('reference frame-field display is inline-block', async () =>
        expectEqual('display', (await readStyles(reference, 'frame-field')).display, 'inline-block')
      );
      await check('reference frame-field background-color is rgb(255, 255, 255)', async () =>
        expectEqual('background-color', (await readStyles(reference, 'frame-field')).backgroundColor, 'rgb(255, 255, 255)')
      );

      await check('frame stage: reference shows the 14 frame case ids in order', async () => {
        const ids = await assertCaseIds(reference, casesFor('frame').map((entry) => entry.id));
        return `${ids.length} cells`;
      });
      await check('frame stage: fork shows the 14 frame case ids in order', async () => {
        const ids = await assertCaseIds(fork, casesFor('frame').map((entry) => entry.id));
        return `${ids.length} cells`;
      });

      const themeNames = await reference.frame.evaluate(() => window.__visual.themes);
      await check('reference exports 59 themes', async () => expectEqual('theme count', themeNames.length, 59));
      await check('reference theme names equal COMPARISON_THEMES as a set', async () => {
        const expected = [...COMPARISON_THEMES].sort();
        const actual = [...themeNames].sort();
        const sameSet = expected.length === actual.length && expected.every((name, index) => actual[index] === name);
        if (!sameSet) {
          const missing = expected.filter((name) => !actual.includes(name));
          const extra = actual.filter((name) => !expected.includes(name));
          throw new Error(`missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'}`);
        }
        return `${actual.length} names`;
      });

      await applyStage(sides, 'button');

      await check('reference button-default type is button', async () =>
        expectEqual('type', (await readStyles(reference, 'button-default')).type, 'button')
      );
      await check('reference button-default display is inline-flex', async () =>
        expectEqual('display', (await readStyles(reference, 'button-default')).display, 'inline-flex')
      );
      await check('reference button-default padding-left is 10px', async () =>
        expectEqual('padding-left', (await readStyles(reference, 'button-default')).paddingLeft, '10px')
      );
      await check('reference button-default ::before border-top-width is 2px', async () =>
        expectEqual('::before border-top-width', (await readStyles(reference, 'button-default')).before.borderTopWidth, '2px')
      );
      await check('reference button-default ::before border-top-color is rgb(254, 254, 254)', async () =>
        expectEqual('::before border-top-color', (await readStyles(reference, 'button-default')).before.borderTopColor, 'rgb(254, 254, 254)')
      );
      await check('reference button-default height is 36', async () =>
        expectEqual('height', (await readStyles(reference, 'button-default')).rect.height, 36)
      );

      await check('fork button-default display is inline-flex', async () =>
        expectEqual('display', (await readStyles(fork, 'button-default')).display, 'inline-flex')
      );
      await check('fork button-default has a 2px top border (element or ::before)', async () => {
        const style = await readStyles(fork, 'button-default');
        const layer = style.borderTopWidth === '2px' ? 'element' : style.before.borderTopWidth === '2px' ? '::before' : null;
        if (!layer) {
          throw new Error(`element ${style.borderTopWidth}, ::before ${style.before.borderTopWidth}`);
        }
        return `on the ${layer}`;
      });

      await check('button stage: reference shows the 18 button case ids in order', async () => {
        const ids = await assertCaseIds(reference, casesFor('button').map((entry) => entry.id));
        return `${ids.length} cells`;
      });
      await check('button stage: fork shows the 18 button case ids in order', async () => {
        const ids = await assertCaseIds(fork, casesFor('button').map((entry) => entry.id));
        return `${ids.length} cells`;
      });

      for (const side of [reference, fork]) {
        await check(`${side.name} focused button matches :focus-visible`, async () => {
          const state = await focusCase(side, 'button-focus');
          await blurCase(side, 'button-focus');
          return expectTrue('matches(:focus-visible)', state.focusVisible);
        });
      }

      await check('reference original/frame-window capture has more than one colour', async () => {
        const buffer = buffers['original/reference/frame-window.png'];
        if (!buffer) throw new Error('the original/reference/frame-window capture is missing');
        const count = distinctColours(buffer);
        if (count <= 1) throw new Error(`${count} distinct colour, the cell is blank`);
        return `${count} distinct colours`;
      });
    });
  } catch (error) {
    sessionError = error;
  }

  const passed = results.filter((result) => result.ok).length;
  const failed = results.length - passed;
  console.log(`SMOKE: ${passed} PASS, ${failed} FAIL`);
  if (sessionError) {
    console.error(`SMOKE ERROR: ${sessionError.stack ?? sessionError.message}`);
    process.exitCode = 1;
    return;
  }
  if (failed > 0) {
    process.exitCode = 1;
  }
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  const mode = process.argv.includes('--smoke') ? 'smoke' : 'capture';
  const task = mode === 'smoke' ? runSmoke() : capture().then((result) => {
    console.log(`captured ${Object.keys(result.buffers).length} cells under ${path.relative(visualRoot, result.captureRoot)}`);
  });
  task.catch((error) => {
    console.error(error.stack ?? error.message);
    process.exitCode = 1;
  });
}
