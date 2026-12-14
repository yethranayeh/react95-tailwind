// The gate. One process:
//
//   1. build both sides, serve them, launch Chromium;
//   2. wait for both frames, assert fonts and the case list;
//   3. on every comparison theme: read computed styles, DOM and aria snapshots;
//   4. on the four pixel themes: screenshot each cell on both sides, and the
//      reference stage once;
//   5. check the live reference capture against the committed reference images
//      (REFERENCE_DRIFT_TOLERANCE, 5%, from compare.mjs: they are captured on
//      macOS, CI runs in the Linux container, and the self-test's A6 holds the same
//      images to the same bound);
//   6. compare, apply the exceptions, write .out/report.json and .out/report.md;
//   7. exit 0 pass, 1 unexpected differences or reference drift, 2 harness error.
//
// Steps 3-5 are `collectSession`, exported so self-test.mjs can prove the harness on
// the same collection path the verdict comes from, instead of a second copy of it.
//
// Usage: node test/visual/harness/run.mjs [--record]
//   --record writes the reference images (reference side only) and the exception file
//   from the observed differences, then continues as a normal check. It records at
//   parity too -- an empty exception file -- after asserting the reference document
//   carries styled-components' injected style tags and the fork document none, so a
//   fixture rendering one bundle on both sides still fails instead of recording nothing
//   as "no differences" (assertDistinctBundles).
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES, STAGES, casesFor } from '../cases.mjs';
import { COMPARISON_THEMES, PIXEL_THEMES } from '../themes.mjs';
import { firstDifference, readA11y } from './a11y.mjs';
import { outRoot, repoRoot, visualRoot } from './build.mjs';
import {
  applyStage,
  applyTheme,
  assertCaseIds,
  assertFonts,
  blurCase,
  focusCase,
  waitForReady,
  withSession,
} from './capture.mjs';
import {
  applyExceptions,
  comparePixels,
  compareProbes,
  EXCEPTIONS_COMMENT,
  loadExceptions,
  REFERENCE_DRIFT_TOLERANCE,
  writeExceptions,
} from './compare.mjs';
import { diffDomEntries, readDom } from './dom.mjs';
import { flattenProbes, readProbes } from './probe.mjs';
import { buildReport, printSummary, writeReport } from './report.mjs';

const SIDES = ['reference', 'fork'];
// The owner of an exception entry is the task that owns the port the case measures. Each
// case may carry its own `owner` (cases.mjs); the Frame and Button cases predate that
// field, so they fall back to the task that owned the comparison when they were recorded.
const DEFAULT_OWNER = 'R95-6';
const CASE_OWNER = new Map(CASES.filter((entry) => entry.owner).map((entry) => [entry.id, entry.owner]));
const ownerOf = (id) => CASE_OWNER.get(id) ?? DEFAULT_OWNER;
const baselinesRoot = path.join(visualRoot, 'baselines');
const exceptionsFile = path.join(baselinesRoot, 'exceptions.json');
const referenceImageRoot = path.join(baselinesRoot, 'reference');
const includedInReport = (file) => path.relative(repoRoot, file).split(path.sep).join('/');

// Exit code 2: the harness or its setup is wrong.
class SetupFailure extends Error {
  constructor(message, hint = null) {
    super(message);
    this.hint = hint;
  }
}

const caseSelector = (id) => `[data-case="${id}"]`;

// Ratios are recorded with a 0.1% guard band (ceil to three decimals). The reference is
// bounded at 16 px of 24,000 (0.067%) between fresh sessions -- 6 px was the worst Linux
// CI observation, on glyph edges -- and the fork's frame-window and frame-field cells can
// move by 4 pixels (0.017%) on the outermost antialias column of the text between
// Chromium launches; without the band a recorded maximum equal to the observed ratio would
// fail on that wobble alone. 0.1% is 24 pixels of the cell, so a real painted difference --
// the kind this surface exists to catch -- still fails.
const roundUp = (value, places = 3) => {
  const factor = 10 ** places;
  return value === 0 ? 0 : Math.ceil(value * factor) / factor;
};

function parseArgs(argv) {
  const options = { record: false };
  for (const argument of argv) {
    if (argument === '--record') {
      options.record = true;
      continue;
    }
    throw new SetupFailure(
      `unknown argument "${argument}"`,
      'usage: node test/visual/harness/run.mjs [--record]'
    );
  }
  return options;
}

// Both documents have to report the theme and stage that were applied. The reference
// applies its theme through ThemeProvider, the fork through [data-theme]; the
// documentElement dataset flag is the one marker both write after the commit that
// carries the value, so it is what proves the read is not racing the render.
async function assertApplied(sides, theme, stage) {
  for (const sideName of SIDES) {
    const state = await sides[sideName].frame.evaluate(() => ({
      theme: document.documentElement.dataset.visualTheme,
      stage: document.documentElement.dataset.visualStage,
    }));
    if (state.theme !== theme) {
      throw new SetupFailure(`${sideName}: document reports theme "${state.theme}", expected "${theme}"`);
    }
    if (state.stage !== stage) {
      throw new SetupFailure(`${sideName}: document reports stage "${state.stage}", expected "${stage}"`);
    }
  }
}

// ---------------------------------------------------------------------------
// Surfaces 1-3: computed styles, DOM, accessibility, on every comparison theme.

async function collectProbeSurfaces(sides, observations, probes) {
  for (const stage of STAGES) {
    const stageCases = casesFor(stage);
    const ids = stageCases.map((entry) => entry.id);
    await applyStage(sides, stage);
    for (const sideName of SIDES) {
      await assertCaseIds(sides[sideName], ids);
    }

    for (const theme of COMPARISON_THEMES) {
      await applyTheme(sides, theme);
      await assertApplied(sides, theme, stage);

      // One read per frame per theme. The three surfaces of one side run in sequence
      // (one document, one protocol stream); the two sides run side by side.
      const reads = {};
      await Promise.all(
        SIDES.map(async (sideName) => {
          const side = sides[sideName];
          reads[sideName] = {
            probes: await readProbes(side.frame, ids),
            dom: await readDom(side.frame, ids),
            a11y: await readA11y(side.frame, ids),
          };
        })
      );

      const flat = {};
      for (const sideName of SIDES) {
        flat[sideName] = flattenProbes(reads[sideName].probes, ids);
        probes[sideName][theme] = probes[sideName][theme] ?? {};
        probes[sideName][theme][stage] = flat[sideName];
      }
      const probeDifferences = compareProbes(flat.reference, flat.fork);

      for (const entry of stageCases) {
        const id = entry.id;
        const observation = observations[id] ?? {
          id,
          stage,
          computed: {},
          dom: {},
          a11y: { different: false, reference: null, fork: null, theme: null, themes: [], firstDifference: null },
          pixels: null,
        };
        observations[id] = observation;

        for (const difference of probeDifferences[id].differing) {
          const existing = observation.computed[difference.key];
          if (existing) {
            existing.themes.push(theme);
          } else {
            observation.computed[difference.key] = {
              reference: difference.reference,
              fork: difference.fork,
              themes: [theme],
            };
          }
        }

        for (const difference of diffDomEntries(reads.reference.dom[id], reads.fork.dom[id])) {
          const existing = observation.dom[difference.path];
          if (existing) {
            existing.themes.push(theme);
          } else {
            observation.dom[difference.path] = {
              reference: difference.reference,
              fork: difference.fork,
              themes: [theme],
            };
          }
        }

        const referenceSnapshot = reads.reference.a11y[id];
        const forkSnapshot = reads.fork.a11y[id];
        if (referenceSnapshot !== forkSnapshot) {
          observation.a11y.themes.push(theme);
          if (!observation.a11y.different) {
            observation.a11y.different = true;
            observation.a11y.theme = theme;
            observation.a11y.reference = referenceSnapshot;
            observation.a11y.fork = forkSnapshot;
            observation.a11y.firstDifference = firstDifference(referenceSnapshot, forkSnapshot);
          }
        }
      }
    }
  }
}

// Two animation frames after a theme or stage change, in each document: the screenshot
// then lands on a painted frame instead of a partially rasterised one.
export async function settle(sides) {
  await Promise.all(
    SIDES.map((sideName) =>
      sides[sideName].frame.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      )
    )
  );
}

// One cell, from one side's document. The screenshot is taken through the frame
// locator, so it is the cell's own 200x120 box and nothing around it.
export function captureCell(side, id) {
  return side.root.locator(caseSelector(id)).screenshot();
}

// One case cell from one side, including its focus protocol: focus, assert that the
// subject matches :focus-visible, screenshot, blur. Focus is per document, so this is
// per side and never a pair -- focusing the other frame would blur this one. The
// assertion is why a focus ring that never matched cannot read as a pixel difference
// with no cause.
export async function captureCase(side, entry) {
  if (entry.focus) {
    const state = await focusCase(side, entry.id);
    if (!state.focusVisible) {
      throw new SetupFailure(`${side.name}: ${entry.id} does not match :focus-visible after focus()`);
    }
  }
  const image = await captureCell(side, entry.id);
  if (entry.focus) {
    await blurCase(side, entry.id);
  }
  return image;
}

// ---------------------------------------------------------------------------
// Surface 4: pixels, on the four pixel themes, plus the reference stage images.

async function collectPixels(sides, observations, { record, cells, stageImages }) {
  const drift = [];
  let writtenBaselines = 0;

  for (const stage of STAGES) {
    const stageCases = casesFor(stage);
    const ids = stageCases.map((entry) => entry.id);
    await applyStage(sides, stage);
    for (const sideName of SIDES) {
      await assertCaseIds(sides[sideName], ids);
    }

    for (const theme of PIXEL_THEMES) {
      await applyTheme(sides, theme);
      await assertApplied(sides, theme, stage);
      await settle(sides);

      for (const entry of stageCases) {
        const shots = {};
        const focusVisible = {};
        for (const sideName of SIDES) {
          // Focus is per document, so each side is captured on its own: focus,
          // assert :focus-visible, screenshot, blur (see captureCase). `focusVisible`
          // records that both sides carried the focus ring the case asks for.
          shots[sideName] = await captureCase(sides[sideName], entry);
          if (entry.focus) focusVisible[sideName] = true;
        }

        for (const sideName of SIDES) {
          cells[sideName][theme] = cells[sideName][theme] ?? {};
          cells[sideName][theme][stage] = cells[sideName][theme][stage] ?? {};
          cells[sideName][theme][stage][entry.id] = shots[sideName];
        }

        let comparison;
        try {
          comparison = comparePixels(shots.reference, shots.fork);
        } catch (error) {
          throw new SetupFailure(`${theme}/${entry.id}: ${error.message}`);
        }

        const observation = observations[entry.id];
        observation.pixels = observation.pixels ?? {
          ratio: 0,
          differingPixels: 0,
          totalPixels: comparison.totalPixels,
          byTheme: {},
          focusVisible: null,
        };
        observation.pixels.byTheme[theme] = comparison.ratio;
        if (entry.focus) observation.pixels.focusVisible = focusVisible;
        if (comparison.ratio > observation.pixels.ratio) {
          // The report shows the worst theme: that is the one to act on.
          observation.pixels.ratio = comparison.ratio;
          observation.pixels.differingPixels = comparison.differingPixels;
          observation.pixels.totalPixels = comparison.totalPixels;
          observation.pixels.worstTheme = theme;
        }
      }

      // The stage image is taken from the reference side only, after every focus has
      // been released: never a fork render, and never a focus ring that only exists
      // because the capture asked for it.
      const stageImage = await sides.reference.root.locator('#root').screenshot();
      stageImages[theme] = stageImages[theme] ?? {};
      stageImages[theme][stage] = stageImage;
      const baselineFile = path.join(referenceImageRoot, theme, `${stage}.png`);

      if (record) {
        const previous = existsSync(baselineFile) ? await readFile(baselineFile) : null;
        await mkdir(path.dirname(baselineFile), { recursive: true });
        await writeFile(baselineFile, stageImage);
        writtenBaselines += 1;
        drift.push({
          theme,
          stage,
          baseline: includedInReport(baselineFile),
          // Informational: what the previous committed image would have drifted to.
          ratio: previous ? comparePixels(stageImage, previous).ratio : null,
          status: previous ? 're-recorded' : 'written',
        });
        continue;
      }

      if (!existsSync(baselineFile)) {
        throw new SetupFailure(
          `reference baseline missing: ${includedInReport(baselineFile)}`,
          'record the reference images first: node test/visual/harness/run.mjs --record'
        );
      }
      const comparison = comparePixels(stageImage, await readFile(baselineFile));
      drift.push({
        theme,
        stage,
        baseline: includedInReport(baselineFile),
        ratio: comparison.ratio,
        status: comparison.ratio > REFERENCE_DRIFT_TOLERANCE ? 'failed' : 'compared',
      });
    }
  }

  return { drift, writtenBaselines };
}

// ---------------------------------------------------------------------------
// One session: everything the two documents are asked for, in the order the capture
// protocol requires. This is the only collection path -- run.mjs's CLI and
// self-test.mjs both call it, so the harness proof exercises the code the verdict
// comes from.
//
// Returns the observations the gate judges plus the raw material behind them, keyed
// by side, theme, stage and case, so two sessions can be compared by stable keys:
//   observations   { [caseId]: { stage, computed, dom, a11y, pixels } } -- differences only
//   probes         { reference|fork: { [theme]: { [stage]: { [caseId]: record } } } }
//   cells          { reference|fork: { [theme]: { [stage]: { [caseId]: PNG buffer } } } }
//   stageImages    { [theme]: { [stage]: PNG buffer } } -- reference side only
export async function collectSession({ page, sides }, { record = false } = {}) {
  for (const sideName of SIDES) {
    await waitForReady(sides[sideName]);
    await assertFonts(sides[sideName]);
  }
  const deviceScaleFactor = await sides.reference.frame.evaluate(() => window.devicePixelRatio);
  const browserVersion = page.context().browser()?.version() ?? null;

  const observations = {};
  const probes = { reference: {}, fork: {} };
  const cells = { reference: {}, fork: {} };
  const stageImages = {};

  await collectProbeSurfaces(sides, observations, probes);
  const pixels = await collectPixels(sides, observations, { record, cells, stageImages });

  return {
    observations,
    probes,
    cells,
    stageImages,
    drift: pixels.drift,
    writtenBaselines: pixels.writtenBaselines,
    browserVersion,
    deviceScaleFactor,
  };
}

// ---------------------------------------------------------------------------
// Recording

// Every observation that differs on any surface becomes one exception entry: the current
// fork's differences, each owned by the task that owns its case's port.
function buildExceptionFile(observations) {
  const cases = {};
  for (const id of Object.keys(observations).sort()) {
    const observation = observations[id];
    const computed = Object.keys(observation.computed).sort();
    const dom = Object.keys(observation.dom).sort();
    const a11y = observation.a11y.different;
    const maxDiffRatio = roundUp(observation.pixels?.ratio ?? 0);
    if (computed.length === 0 && dom.length === 0 && !a11y && maxDiffRatio === 0) {
      continue;
    }
    const owner = ownerOf(id);
    cases[id] = {
      owner,
      justification: `Recorded from the current fork render; ${owner} owns these differences.`,
      computed,
      dom,
      a11y,
      maxDiffRatio,
    };
  }
  return { $comment: EXCEPTIONS_COMMENT, cases };
}

// The guard `--record` runs before it writes anything. It used to refuse a run in which
// nothing differed, because agreement on every surface was the signature of a fixture
// rendering the same bundle twice. At parity that signature is the normal state, so the
// guard asserts the cause instead of the symptom: styled-components injects its rules as
// `<style data-styled>` tags into the document that renders `react95@4.0.0`, and the fork
// uses none. The reference document must carry at least one and the fork document none.
// That can only hold while each iframe loads its own bundle -- one bundle pointed at both
// sides either loses the tags on the reference (no styled-components) or gains them on the
// fork. Same protection, read from where the isolation actually lives (see the self-test's
// C1 and C2, which prove the same two documents from the other side).
async function assertDistinctBundles(sides) {
  await Promise.all(SIDES.map((sideName) => waitForReady(sides[sideName])));
  const counts = {};
  for (const sideName of SIDES) {
    counts[sideName] = await sides[sideName].frame.evaluate(
      () => document.querySelectorAll('style[data-styled]').length
    );
  }
  if (counts.reference < 1) {
    throw new SetupFailure(
      'the reference document carries no styled-components <style data-styled> tag',
      'the reference fixture is not rendering react95@4.0.0: check test/visual/reference/main.jsx and that the fixture is installed (npm ci --prefix test/visual/reference)'
    );
  }
  if (counts.fork !== 0) {
    throw new SetupFailure(
      `the fork document carries ${counts.fork} styled-components <style data-styled> tag(s)`,
      'the two documents are not isolated: the fork is rendering the reference bundle'
    );
  }
  return `${counts.reference} styled-components <style data-styled> tag(s) on the reference side, 0 on the fork side`;
}

// ---------------------------------------------------------------------------

async function main() {
  const options = parseArgs(process.argv.slice(2));

  // Fail before the build and the browser launch: a check without a recorded exception
  // file has nothing to compare against.
  if (!options.record && !existsSync(exceptionsFile)) {
    throw new SetupFailure(
      `no exception file: ${includedInReport(exceptionsFile)}`,
      'record the current fork differences first: node test/visual/harness/run.mjs --record'
    );
  }

  const collected = await withSession(async (session) => {
    // Before a single baseline image or exception entry is written: prove the two
    // documents render different bundles. See assertDistinctBundles.
    if (options.record) {
      console.log(`GUARD ${await assertDistinctBundles(session.sides)}`);
    }
    return collectSession(session, options);
  });
  const observations = collected.observations;

  if (options.record) {
    const exceptions = buildExceptionFile(observations);
    await writeExceptions(exceptionsFile, exceptions);
    const owners = [...new Set(Object.values(exceptions.cases).map((entry) => entry.owner))];
    console.log(
      `RECORDED ${includedInReport(exceptionsFile)}: ${Object.keys(exceptions.cases).length} cases from the current fork${
        owners.length > 0 ? ` (owners: ${owners.join(', ')})` : ' (no case differs, so the file records none)'
      }.`
    );
    console.log(
      'These exceptions describe the current fork and must shrink: remove each item once the task that owns its case has closed that difference.'
    );
    console.log(
      `RECORDED ${collected.writtenBaselines} reference images under test/visual/baselines/reference (reference side only).`
    );
  }

  if (!existsSync(exceptionsFile)) {
    throw new SetupFailure(
      `no exception file was written: ${includedInReport(exceptionsFile)}`,
      'the recording step did not produce an exception file; check the write permissions on test/visual/baselines'
    );
  }
  const exceptions = await loadExceptions(exceptionsFile);
  const { unexpected, resolved, withinFloor } = applyExceptions(observations, exceptions);

  const parameters = {
    themes: [...COMPARISON_THEMES],
    pixelThemes: [...PIXEL_THEMES],
    stages: [...STAGES],
    cases: CASES.map((entry) => entry.id),
    browserVersion: collected.browserVersion,
    deviceScaleFactor: collected.deviceScaleFactor,
    recorded: options.record,
    maxDriftRatio: REFERENCE_DRIFT_TOLERANCE,
    exceptionsFile: includedInReport(exceptionsFile),
  };

  const report = buildReport({
    parameters,
    observations,
    exceptions,
    unexpected,
    resolved,
    withinFloor,
    drift: collected.drift,
  });

  const written = await writeReport(report, outRoot);
  printSummary(report);

  const driftFailures = collected.drift.filter((entry) => entry.status === 'failed');
  for (const failure of driftFailures) {
    console.error(
      `reference drift: ${failure.theme}/${failure.stage} differs from the committed image by ${(failure.ratio * 100).toFixed(2)}% (limit ${(REFERENCE_DRIFT_TOLERANCE * 100).toFixed(1)}%)`
    );
  }

  const unexpectedCount = Object.keys(unexpected).length;
  if (unexpectedCount > 0) {
    console.error(
      `visual comparison failed: ${unexpectedCount} case(s) differ from the reference outside the recorded exceptions — see ${includedInReport(written.markdownFile)}; a component fix belongs to the task that owns the case (R95-10 for Frame and Button, R95-20 for the Window family), a theme-selector fix to R95-6, a new known difference needs --record and a justification`
    );
  }
  if (driftFailures.length > 0) {
    console.error(
      `reference drift failed on ${driftFailures.length} image(s): the reference images are out of date with the live reference capture — run --record if the reference changed on purpose, otherwise do not widen the tolerance`
    );
  }

  console.log(`report: ${includedInReport(written.jsonFile)} and ${includedInReport(written.markdownFile)}`);
  if (unexpectedCount > 0 || driftFailures.length > 0) return 1;
  console.log('VISUAL: PASS');
  return 0;
}

function hintFor(error) {
  const message = String(error?.message ?? error);
  if (error?.hint) return error.hint;
  if (/ERR_MODULE_NOT_FOUND|Cannot find (module|package)/.test(message)) {
    return 'a dependency is missing: npm ci && npm ci --prefix test/visual/reference';
  }
  if (/Executable doesn't exist|browserType\.launch|playwright install|Failed to launch/i.test(message)) {
    return 'the pinned browser is missing: npx playwright install chromium';
  }
  if (/Command failed|build/.test(message)) {
    return 'a fixture build failed: read the Vite output above and fix the fixture, not the case list';
  }
  return null;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      const hint = hintFor(error);
      const label = error instanceof SetupFailure ? 'visual harness error' : 'visual harness error (unexpected)';
      console.error(`${label}: ${error.message}`);
      if (hint) console.error(`fix: ${hint}`);
      if (!(error instanceof SetupFailure) && error.stack) console.error(error.stack);
      process.exitCode = 2;
    });
}

export { caseSelector, hintFor, main, SetupFailure };
