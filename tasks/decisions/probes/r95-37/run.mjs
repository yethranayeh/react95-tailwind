// R95-37 probe driver: build the committed page, serve the build, drive Chromium.
//
//   node tasks/decisions/probes/r95-37/run.mjs
//
// Renders the four scrollbar consumers in three themes, twice each:
//   css   - normal Chromium: useScrollbarMode picks 'css' (native ::-webkit-scrollbar)
//   drawn - CSS.supports('-moz-appearance','none') forced true: mode picks 'drawn' (overlay)
// Expects the corrected behavior: css mode paints 26px classic bars in a 26px gutter
// (offsetWidth-clientWidth = 26) with no scrollbar-width:thin, and TextInput auto height
// matches between modes. Saves <theme>-<mode>.png, -pair.png and -diff.png into this
// directory, prints measured geometry, bar-strip pixel evidence and pixel diffs between
// the css and drawn screenshots, and exits 1 when an assertion fails.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';
import { build } from 'vite';
import pngjs from 'pngjs';
import pixelmatch from 'pixelmatch';

const { PNG } = pngjs;

import { outDir } from './vite.config.mjs';

const require = createRequire(import.meta.url);
const probeDir = fileURLToPath(new URL('./', import.meta.url));
const pagePath = '/tasks/decisions/probes/r95-37/index.html';
const VIEWPORT = { width: 1000, height: 1000 };
const THEMES = ['original', 'candy', 'windows1'];
const MODES = ['css', 'drawn'];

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
const rectText = rect =>
  rect
    ? `${rect.x},${rect.y} ${rect.width}x${rect.height}`
    : 'none';

const results = [];
const assert = (label, ok, detail) => {
  results.push({ label, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${detail === undefined ? '' : ` — ${detail}`}`);
};
const info = (label, value) => {
  console.log(`     ${label}: ${typeof value === 'string' ? value : JSON.stringify(value)}`);
};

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

const MEASURE = () => {
  const roundValue = v => Math.round(v * 100) / 100;
  const rectOf = el => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return {
      x: roundValue(b.x),
      y: roundValue(b.y),
      width: roundValue(b.width),
      height: roundValue(b.height),
      right: roundValue(b.right),
      bottom: roundValue(b.bottom)
    };
  };
  const selectors = {
    'scrollview': {
      wrapper: '[data-probe="scrollview"]',
      target: '[data-probe="scrollview"] > div',
      overlay: '[data-probe="scrollview"] > [aria-hidden="true"]'
    },
    'textinput-default': {
      wrapper: '[data-probe="textinput-default-section"] [data-testid="variant-default"]',
      target: '[data-probe="textinput-default-section"] textarea',
      overlay: '[data-probe="textinput-default-section"] [aria-hidden="true"]'
    },
    'textinput-flat': {
      wrapper: '[data-probe="textinput-flat-section"] [data-testid="variant-flat"]',
      target: '[data-probe="textinput-flat-section"] textarea',
      overlay: '[data-probe="textinput-flat-section"] [aria-hidden="true"]'
    },
    'bare': {
      wrapper: '[data-probe="bare-scrollbars"]',
      target: '[data-probe="bare-target"]',
      overlay: '[data-probe="bare-scrollbars"] > [aria-hidden="true"]'
    }
  };
  const colorOf = name => {
    const probe = document.createElement('div');
    probe.style.color = `var(--t-${name})`;
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  };
  const out = {};
  for (const [name, sel] of Object.entries(selectors)) {
    const wrapper = document.querySelector(sel.wrapper);
    const target = document.querySelector(sel.target);
    const overlay = document.querySelector(sel.overlay);
    const ts = target ? getComputedStyle(target) : null;
    const tracks = overlay ? [...overlay.querySelectorAll('.w95-scrollbar-track')] : [];
    const thumbs = overlay ? [...overlay.querySelectorAll('.w95-scrollbar-thumb')] : [];
    const buttons = overlay ? [...overlay.querySelectorAll('.w95-scrollbar-button')] : [];
    const corner = overlay ? overlay.querySelector('.w95-scrollbar-corner') : null;
    const bars = overlay
      ? [...overlay.children].filter(el => !el.classList.contains('w95-scrollbar-corner'))
      : [];
    out[name] = {
      wrapper: rectOf(wrapper),
      target: rectOf(target),
      targetClasses: target ? [...target.classList] : [],
      offsetWidth: target ? target.offsetWidth : null,
      offsetHeight: target ? target.offsetHeight : null,
      clientWidth: target ? target.clientWidth : null,
      clientHeight: target ? target.clientHeight : null,
      scrollWidth: target ? target.scrollWidth : null,
      scrollHeight: target ? target.scrollHeight : null,
      paddingRight: ts ? ts.paddingRight : null,
      paddingBottom: ts ? ts.paddingBottom : null,
      scrollbarWidth: ts ? ts.scrollbarWidth : null,
      scrollbarColor: ts ? ts.scrollbarColor : null,
      borderRight: ts ? ts.borderRightWidth : null,
      borderBottom: ts ? ts.borderBottomWidth : null,
      borderTop: ts ? ts.borderTopWidth : null,
      borderLeft: ts ? ts.borderLeftWidth : null,
      overlay: rectOf(overlay),
      overlayPresent: Boolean(overlay),
      overlayAriaHidden: overlay ? overlay.getAttribute('aria-hidden') : null,
      bars: bars.map(rectOf),
      tracks: tracks.map(rectOf),
      thumbs: thumbs.map(thumb => ({
        rect: rectOf(thumb),
        inlineHeight: thumb.style.height || null,
        inlineWidth: thumb.style.width || null,
        outline: getComputedStyle(thumb).outlineColor
      })),
      buttons: buttons.map(rectOf),
      corner: rectOf(corner),
      cornerBg: corner ? getComputedStyle(corner).backgroundColor : null
    };
  }
  return {
    theme: document.documentElement.dataset.theme,
    pointerFine: window.matchMedia('(pointer: fine)').matches,
    docHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
    guard: {
      webkitScrollbar: CSS.supports('selector(::-webkit-scrollbar)'),
      mozSelection: CSS.supports('selector(::-moz-selection)'),
      guardRule: CSS.supports(
        '(not selector(::-webkit-scrollbar)) or selector(::-moz-selection)'
      ),
      mozAppearance: CSS.supports('-moz-appearance', 'none')
    },
    palette: {
      material: colorOf('material'),
      materialText: colorOf('material-text'),
      borderLightest: colorOf('border-lightest'),
      borderDark: colorOf('border-dark'),
      borderLight: colorOf('border-light'),
      canvas: colorOf('canvas'),
      flatLight: colorOf('flat-light'),
      flatDark: colorOf('flat-dark')
    },
    probes: out
  };
};

const initScript = mode => {
  if (mode !== 'drawn') return null;
  return () => {
    const originalSupports = CSS.supports.bind(CSS);
    CSS.supports = function (...args) {
      const first = String(args[0] ?? '');
      if (first.includes('-moz-appearance')) {
        return true;
      }
      return originalSupports(...args);
    };
  };
};

const diffPixels = (aPath, bPath, diffPath) => {
  const a = PNG.sync.read(readFileSync(aPath));
  const b = PNG.sync.read(readFileSync(bPath));
  if (a.width !== b.width || a.height !== b.height) {
    return { error: 'size mismatch' };
  }
  const diff = new PNG({ width: a.width, height: a.height });
  const count = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
    threshold: 0.05,
    includeAA: true
  });
  writeFileSync(diffPath, PNG.sync.write(diff));
  let minX = a.width;
  let minY = a.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) {
      const i = (y * a.width + x) * 4;
      if (
        a.data[i] !== b.data[i] ||
        a.data[i + 1] !== b.data[i + 1] ||
        a.data[i + 2] !== b.data[i + 2]
      ) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  return {
    total: a.width * a.height,
    differingPixels: count,
    percent: Math.round((count / (a.width * a.height)) * 10000) / 100,
    bbox: maxX >= 0 ? { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 } : null
  };
};

const rgbKey = value => {
  const match = String(value).match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  return match ? `${match[1]},${match[2]},${match[3]}` : String(value);
};

/*
 * Pixel evidence for the native CSS scrollbars in css mode: inside each target,
 * crop the right 26px strip (vertical bar), the bottom 26px strip (horizontal
 * bar, stopping before the corner) and the 26x26 corner, and count which theme
 * palette colors appear there. A painted Win95 bar has many material/canvas
 * pixels (thumb/buttons/corner), many lightest/flat-light pixels (dotted track)
 * and some material-text pixels (arrow wedges).
 */
const analyzeBarStrips = (imagePath, probes, palette) => {
  const png = PNG.sync.read(readFileSync(imagePath));
  const paletteKeys = Object.fromEntries(
    Object.entries(palette).map(([name, value]) => [name, rgbKey(value)])
  );
  const boxStats = box => {
    const counts = new Map();
    let total = 0;
    const x0 = Math.max(0, Math.round(box.x0));
    const x1 = Math.min(png.width, Math.round(box.x1));
    const y0 = Math.max(0, Math.round(box.y0));
    const y1 = Math.min(png.height, Math.round(box.y1));
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * png.width + x) * 4;
        const key = `${png.data[i]},${png.data[i + 1]},${png.data[i + 2]}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
        total++;
      }
    }
    const named = {};
    for (const [name, key] of Object.entries(paletteKeys)) {
      named[name] = counts.get(key) ?? 0;
    }
    const top = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([key, count]) => `${key}:${count}`);
    return {
      rect: { x0, y0, x1, y1, width: x1 - x0, height: y1 - y0 },
      total,
      distinct: counts.size,
      palette: named,
      top
    };
  };
  const out = {};
  for (const [name, p] of Object.entries(probes)) {
    const t = p.target;
    const br = parseFloat(p.borderRight) || 0;
    const bb = parseFloat(p.borderBottom) || 0;
    const bt = parseFloat(p.borderTop) || 0;
    const bl = parseFloat(p.borderLeft) || 0;
    const innerRight = t.right - br;
    const innerBottom = t.bottom - bb;
    const innerLeft = t.x + bl;
    const innerTop = t.y + bt;
    out[name] = {
      vertical: boxStats({
        x0: innerRight - 26,
        x1: innerRight,
        y0: innerTop,
        y1: innerBottom - 26
      }),
      horizontal: boxStats({
        x0: innerLeft,
        x1: innerRight - 26,
        y0: innerBottom - 26,
        y1: innerBottom
      }),
      corner: boxStats({
        x0: innerRight - 26,
        x1: innerRight,
        y0: innerBottom - 26,
        y1: innerBottom
      })
    };
  }
  return out;
};

const composePair = (leftPath, rightPath, outPath, gap = 12) => {
  const left = PNG.sync.read(readFileSync(leftPath));
  const right = PNG.sync.read(readFileSync(rightPath));
  const width = left.width + gap + right.width;
  const height = Math.max(left.height, right.height);
  const out = new PNG({ width, height });
  out.data.fill(0x20);
  PNG.bitblt(left, out, 0, 0, left.width, left.height, 0, 0);
  PNG.bitblt(right, out, 0, 0, right.width, right.height, left.width + gap, 0);
  writeFileSync(outPath, PNG.sync.write(out));
};

const main = async () => {
  console.log(`probe: ${probeDir}`);
  console.log(
    `vite ${require('vite/package.json').version}, playwright ${require('playwright/package.json').version}`
  );

  await build({ configFile: path.join(probeDir, 'vite.config.mjs'), logLevel: 'warn' });
  const { origin, server } = await serve(outDir);
  // Playwright's headless default args include --hide-scrollbars, which suppresses
  // every native scrollbar (custom ::-webkit-scrollbar included) and would make css
  // mode look bar-less for a reason unrelated to the app's CSS. Drop it so css mode
  // is measured with real Chromium scrollbar painting.
  const browser = await chromium.launch({
    ignoreDefaultArgs: ['--hide-scrollbars']
  });
  console.log(
    `chromium ${browser.version()}, viewport ${VIEWPORT.width}x${VIEWPORT.height}, --hide-scrollbars ignored`
  );

  const summary = {};

  try {
    for (const theme of THEMES) {
      summary[theme] = {};
      for (const mode of MODES) {
        console.log(`\n# theme ${theme} / mode ${mode}`);
        const context = await browser.newContext({ viewport: VIEWPORT });
        const script = initScript(mode);
        if (script) {
          await context.addInitScript(script);
        }
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(String(error)));
        page.on('console', message => {
          if (message.type() === 'error') errors.push(message.text());
        });
        await page.goto(`${origin}${pagePath}?theme=${theme}`, { waitUntil: 'load' });
        await page.waitForSelector('[data-probe="scrollview"]');
        await page.evaluate(() => document.fonts.ready);

        if (mode === 'css') {
          await page.waitForFunction(() => {
            const targets = [
              document.querySelector('[data-probe="scrollview"] > div'),
              document.querySelector('[data-probe="textinput-default-section"] textarea'),
              document.querySelector('[data-probe="textinput-flat-section"] textarea'),
              document.querySelector('[data-probe="bare-target"]')
            ];
            return targets.every(t => t && t.classList.contains('custom-scrollbar'));
          });
        } else {
          await page.waitForFunction(() => {
            const overlays = [...document.querySelectorAll('[aria-hidden="true"]')];
            const tracks = document.querySelectorAll(
              '[aria-hidden="true"] .w95-scrollbar-track'
            );
            const thumbs = [...document.querySelectorAll('[aria-hidden="true"] .w95-scrollbar-thumb')];
            return (
              overlays.length >= 4 &&
              tracks.length >= 8 &&
              thumbs.length >= 8 &&
              thumbs.every(t => {
                const r = t.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
              })
            );
          });
        }
        await page.evaluate(
          () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        );

        const measured = await page.evaluate(MEASURE);
        const file = path.join(probeDir, `${theme}-${mode}.png`);
        await page.screenshot({ path: file });
        if (mode === 'css') {
          measured.barStrips = analyzeBarStrips(file, measured.probes, measured.palette);
        }
        summary[theme][mode] = measured;

        info('theme label / pointer:fine', `${measured.theme} / ${measured.pointerFine}`);
        info('document height / viewport', `${measured.docHeight} / ${measured.innerHeight}`);
        info(
          'CSS.supports guard',
          `selector(::-webkit-scrollbar)=${measured.guard.webkitScrollbar} selector(::-moz-selection)=${measured.guard.mozSelection} guard=${measured.guard.guardRule} -moz-appearance=${measured.guard.mozAppearance}`
        );
        assert(
          `${theme}/${mode}: data-theme applied (${measured.theme})`,
          measured.theme === theme
        );
        assert(
          `${theme}/${mode}: matchMedia('(pointer: fine)') is true`,
          measured.pointerFine === true
        );
        assert(
          `${theme}/${mode}: page fits the ${VIEWPORT.width}x${VIEWPORT.height} viewport`,
          measured.docHeight <= VIEWPORT.height,
          `${measured.docHeight} <= ${VIEWPORT.height}`
        );
        assert(
          `${theme}/${mode}: @supports scrollbar guard evaluates false in this Chromium`,
          measured.guard.guardRule === false &&
            measured.guard.mozSelection === false &&
            measured.guard.webkitScrollbar === true,
          `guard ${measured.guard.guardRule}, webkitScrollbar ${measured.guard.webkitScrollbar}, mozSelection ${measured.guard.mozSelection}`
        );

        for (const [name, p] of Object.entries(measured.probes)) {
          info(
            name,
            `classes=[${p.targetClasses.join(' ')}] offset ${p.offsetWidth}x${p.offsetHeight} client ${p.clientWidth}x${p.clientHeight} scroll ${p.scrollWidth}x${p.scrollHeight} padR/B ${p.paddingRight}/${p.paddingBottom} scrollbarWidth ${p.scrollbarWidth} scrollbarColor ${p.scrollbarColor}`
          );
          info(
            `${name} target/overlay`,
            `target ${rectText(p.target)} overlay ${rectText(p.overlay)} tracks ${p.tracks.length} thumbs [${p.thumbs
              .map(t => `${t.rect.width}x${t.rect.height}`)
              .join(', ')}] corner ${p.corner ? `${p.corner.width}x${p.corner.height}` : 'none'}`
          );

          const bothOverflow =
            p.scrollWidth > p.clientWidth && p.scrollHeight > p.clientHeight;
          assert(
            `${theme}/${mode} ${name}: both axes overflow`,
            bothOverflow,
            `scroll ${p.scrollWidth}x${p.scrollHeight} vs client ${p.clientWidth}x${p.clientHeight}`
          );

          if (mode === 'css') {
            assert(
              `${theme}/${mode} ${name}: css mode has custom-scrollbar class and NO overlay DOM`,
              p.targetClasses.includes('custom-scrollbar') && !p.overlayPresent,
              `overlayPresent ${p.overlayPresent}`
            );
            assert(
              `${theme}/${mode} ${name}: computed scrollbar-width is not thin`,
              p.scrollbarWidth !== 'thin' && p.scrollbarWidth !== 'none',
              `scrollbarWidth ${p.scrollbarWidth}`
            );
            const gutterX =
              p.offsetWidth - p.clientWidth -
              (parseFloat(p.borderLeft) || 0) -
              (parseFloat(p.borderRight) || 0);
            const gutterY =
              p.offsetHeight - p.clientHeight -
              (parseFloat(p.borderTop) || 0) -
              (parseFloat(p.borderBottom) || 0);
            assert(
              `${theme}/${mode} ${name}: native CSS bars take a 26px gutter on both axes`,
              gutterX === 26 && gutterY === 26,
              `gutter ${gutterX}x${gutterY} (offset ${p.offsetWidth}x${p.offsetHeight} client ${p.clientWidth}x${p.clientHeight} border ${p.borderLeft}/${p.borderRight}/${p.borderTop}/${p.borderBottom})`
            );
            const strips = measured.barStrips[name];
            info(
              `${name} bar-strip pixels`,
              `vertical ${strips.vertical.rect.width}x${strips.vertical.rect.height} ${JSON.stringify(strips.vertical.palette)} | horizontal ${strips.horizontal.rect.width}x${strips.horizontal.rect.height} ${JSON.stringify(strips.horizontal.palette)} | corner ${JSON.stringify(strips.corner.palette)}`
            );
            const flat = p.targetClasses.includes('custom-scrollbar-flat');
            const trackBg = flat ? 'canvas' : 'borderLightest';
            const trackDot = flat ? 'flatLight' : 'material';
            // The corner rule has no flat override in either mode: --t-material
            // (with the flat outline on its inner edge), matching the drawn corner.
            const cornerColor = 'material';
            const v = strips.vertical.palette;
            const h = strips.horizontal.palette;
            const c = strips.corner.palette;
            const arrowText = 'materialText';
            assert(
              `${theme}/${mode} ${name}: CSS paints vertical bar (track+thumb+arrows) in the 26px strip`,
              v[trackBg] >= 200 && v[trackDot] >= 150 && v[arrowText] >= 50,
              `trackBg ${v[trackBg]}, trackDot ${v[trackDot]}, arrows ${v[arrowText]}, distinct ${strips.vertical.distinct}`
            );
            assert(
              `${theme}/${mode} ${name}: CSS paints horizontal bar (track+thumb+arrows) in the 26px strip`,
              h[trackBg] >= 100 && h[trackDot] >= 80 && h[arrowText] >= 30,
              `trackBg ${h[trackBg]}, trackDot ${h[trackDot]}, arrows ${h[arrowText]}, distinct ${strips.horizontal.distinct}`
            );
            assert(
              `${theme}/${mode} ${name}: CSS paints the 26x26 corner`,
              c[cornerColor] >= 400,
              `corner ${cornerColor} ${c[cornerColor]} of ${strips.corner.total}`
            );
          } else {
            const hasHidden = p.targetClasses.includes('w95-scrollbar-hidden');
            const hasOverlay = p.overlayPresent && p.overlayAriaHidden === 'true';
            const hasTracks = p.tracks.length === 2;
            const hasCorner = p.corner && p.corner.width === 26 && p.corner.height === 26;
            assert(
              `${theme}/${mode} ${name}: drawn mode hides native bar and renders overlay+tracks+26px corner`,
              hasHidden && hasOverlay && hasTracks && Boolean(hasCorner),
              `hiddenClass ${hasHidden}, overlay ${hasOverlay}, tracks ${p.tracks.length}, corner ${p.corner ? `${p.corner.width}x${p.corner.height}` : 'none'}, scrollbarWidth ${p.scrollbarWidth}`
            );
          }
        }
        assert(
          `${theme}/${mode}: no page errors`,
          errors.length === 0,
          errors.length === 0 ? 'none' : errors.join(' | ')
        );
        await context.close();
      }

      const cssProbes = summary[theme].css.probes;
      const drawnProbes = summary[theme].drawn.probes;
      for (const name of Object.keys(cssProbes)) {
        const c = cssProbes[name];
        const d = drawnProbes[name];
        const sameRect = (a, b) =>
          a && b &&
          ['x', 'y', 'width', 'height'].every(key => Math.abs(a[key] - b[key]) < 0.01);
        assert(
          `${theme} ${name}: css and drawn target/wrapper page geometry match`,
          sameRect(c.target, d.target) && sameRect(c.wrapper, d.wrapper),
          `target css ${rectText(c.target)} drawn ${rectText(d.target)}; wrapper css ${rectText(c.wrapper)} drawn ${rectText(d.wrapper)}`
        );
        if (name === 'textinput-default' || name === 'textinput-flat') {
          assert(
            `${theme} ${name}: TextInput offsetHeight css == drawn`,
            c.offsetHeight === d.offsetHeight && c.offsetWidth === d.offsetWidth,
            `css ${c.offsetWidth}x${c.offsetHeight} drawn ${d.offsetWidth}x${d.offsetHeight}`
          );
        }
      }

      const cssPath = path.join(probeDir, `${theme}-css.png`);
      const drawnPath = path.join(probeDir, `${theme}-drawn.png`);
      composePair(cssPath, drawnPath, path.join(probeDir, `${theme}-pair.png`));
      const diff = diffPixels(
        cssPath,
        drawnPath,
        path.join(probeDir, `${theme}-diff.png`)
      );
      console.log(`\n# pixel diff ${theme}: css.png (left of pair) vs drawn.png (right of pair)`);
      info('pixel diff', diff);
      info('css gutter per probe', Object.fromEntries(
        Object.entries(cssProbes).map(([n, p]) => [
          n,
          `${p.offsetWidth - p.clientWidth}x${p.offsetHeight - p.clientHeight}`
        ])
      ));
      info('drawn offsetWidth-clientWidth per probe', Object.fromEntries(
        Object.entries(drawnProbes).map(([n, p]) => [
          n,
          `${p.offsetWidth - p.clientWidth}x${p.offsetHeight - p.clientHeight}`
        ])
      ));
    }
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }

  writeFileSync(
    path.join(probeDir, 'measurements.json'),
    JSON.stringify(summary, null, 2)
  );

  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} assertions PASS`);
  return failed.length === 0 ? 0 : 1;
};

main()
  .then(code => {
    process.exitCode = code;
  })
  .catch(error => {
    console.error(`probe error: ${error?.message ?? error}`);
    if (error?.stack) console.error(error.stack);
    process.exitCode = 2;
  });
