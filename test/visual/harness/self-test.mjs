// Proves the harness before its verdict is believed (design record, section 9):
//
//   A. Determinism. Two independent sessions -- fresh browser, context and page, and
//      the same build -- run the check's own collection path. Their probe tables must
//      be deep-equal, and their reference PNGs must differ by at most the documented
//      bounds: 16 px in a cell, 320 px in a stage image (REFERENCE_CELL_PIXEL_BOUND,
//      REFERENCE_STAGE_PIXEL_BOUND), while the fork's cells are bounded at 24 px per
//      cell (FORK_CELL_PIXEL_BOUND). Byte-equality holds on macOS and cannot hold in
//      the pinned Linux container, where glyph-edge rasterisation moves a few pixels
//      between launches (6 px was the worst CI observation), so the bound is measured
//      and each assertion prints the worst image it saw. A7 and A8 keep both bounds
//      gates: a real reference cell altered by 17 px, or by a 100 px block, still fails
//      the reference comparator, and a real fork cell altered by 25 px, or by a 100 px
//      block, still fails the fork comparator. The self-test reports 18 assertions.
//      The live reference stage images are then compared
//      with the committed ones at REFERENCE_DRIFT_TOLERANCE, the gate's own 5%, because
//      the committed images were recorded on the recording platform and the gate runs
//      in the pinned Linux container. The proof step must not be stricter than the gate
//      it proves: at 0% it could never pass where the gate does.
//   B. Mutation and isolation. One style declaration injected into the FORK document
//      only must reach the fork's probe, be reported as unexpected by
//      applyExceptions (the gate would fail), change the fork's cell in pixels -- and
//      leave the reference document's probe records byte-identical. A mutation that
//      moved the reference numbers would mean the two sides share a document or a
//      style scope.
//   C. Isolation structure. The two iframes are different Frame objects with
//      different document roots, each with one #root, and only the fork carries the
//      data-theme contract.
//   D. The pixel budget. The gate's pixel bound is the recorded maximum plus
//      PIXEL_PLATFORM_TOLERANCE for a case with a recorded maximum, and PIXEL_FLOOR_RATIO
//      (24 px of a 24,000 px cell) for a case with no recorded maximum. Pure assertions on
//      applyExceptions, without a browser or a baseline: the measured CI overshoot passes,
//      the boundary passes, one tenth of a point above it fails, and a case with no
//      recorded maximum passes up to the floor and fails above it, proven on a real fork
//      cell from the first session altered by 24 px, 25 px and a 10x10 block. A fourth,
//      in the same pure style, proves the zero-width bevel normalisation on the probe's
//      own `normalise`: two unpainted bevels collapse to one record, while a border that
//      paints still differs on its width and style.
//
// Nothing here retries: a determinism failure is reported as a failure.
//
// Usage: node test/visual/harness/self-test.mjs
// Exit 0 every assertion passes, 1 an assertion failed, 2 the harness or its setup is
// wrong. Diagnostics land in test/visual/.out/self-test/; the baselines are only read.
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { CASES, STAGES, casesFor } from '../cases.mjs';
import { PIXEL_THEMES } from '../themes.mjs';
import { buildAll, outRoot, repoRoot, visualRoot } from './build.mjs';
import { applyStage, applyTheme, assertCaseIds, withSession } from './capture.mjs';
import {
  applyExceptions,
  comparePixels,
  compareProbes,
  loadExceptions,
  PIXEL_FLOOR_RATIO,
  PIXEL_PLATFORM_TOLERANCE,
  REFERENCE_DRIFT_TOLERANCE,
} from './compare.mjs';
import { flattenProbes, normalise, readProbes } from './probe.mjs';
import { captureCase, caseSelector, collectSession, hintFor, settle, SetupFailure } from './run.mjs';

const SIDES = ['reference', 'fork'];
const MUTATION_THEME = 'original';
const baselinesRoot = path.join(visualRoot, 'baselines');
const exceptionsFile = path.join(baselinesRoot, 'exceptions.json');
const referenceImageRoot = path.join(baselinesRoot, 'reference');
const diagnosticsRoot = path.join(outRoot, 'self-test');
const diagnosticsFile = path.join(diagnosticsRoot, 'self-test.json');
const relative = (file) => path.relative(repoRoot, file).split(path.sep).join('/');

// The injection candidates, in the order the design fixes. `key` is the flattened
// probe key (and the exception key) the mutation must surface as; `css` is the
// property name a stylesheet takes. The first pair not already recorded for its case
// is the one to inject: injecting a recorded key would prove nothing, because the
// gate already expects it.
const MUTATIONS = [
  { key: 'backgroundColor', css: 'background-color', value: 'rgb(1, 2, 3)' },
  { key: 'color', css: 'color', value: 'rgb(1, 2, 3)' },
  { key: 'fontSize', css: 'font-size', value: '21px' },
  { key: 'paddingLeft', css: 'padding-left', value: '21px' },
  { key: 'letterSpacing', css: 'letter-spacing', value: '3px' },
  { key: 'lineHeight', css: 'line-height', value: '31px' },
];

const results = [];
let mutation = null;

async function check(id, label, run) {
  try {
    const detail = await run();
    results.push({ id, label, ok: true, detail: detail ?? null });
    console.log(`PASS ${id} ${label}${detail ? ` (${detail})` : ''}`);
  } catch (error) {
    const detail = String(error?.message ?? error);
    results.push({ id, label, ok: false, detail });
    console.log(`FAIL ${id} ${label}: ${detail}`);
  }
}

// ---------------------------------------------------------------------------
// A. Determinism

// Stable JSON, key order included: both sessions build their tables in the same
// deterministic order, so a differing serialisation is a real difference.
function firstProbeDifference(left, right) {
  const themes = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const theme of themes) {
    const leftStages = left[theme] ?? {};
    const rightStages = right[theme] ?? {};
    for (const stage of new Set([...Object.keys(leftStages), ...Object.keys(rightStages)])) {
      const leftCases = leftStages[stage] ?? {};
      const rightCases = rightStages[stage] ?? {};
      for (const id of new Set([...Object.keys(leftCases), ...Object.keys(rightCases)])) {
        if (JSON.stringify(leftCases[id]) !== JSON.stringify(rightCases[id])) {
          return `${theme}/${stage}/${id}`;
        }
      }
    }
  }
  return null;
}

function countProbeRecords(table) {
  let records = 0;
  for (const stages of Object.values(table)) {
    for (const cases of Object.values(stages)) records += Object.keys(cases).length;
  }
  return records;
}

async function writePair(directory, name, first, second) {
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, `${name}.session1.png`), first);
  await writeFile(path.join(directory, `${name}.session2.png`), second);
}

// For a mismatch, how much of the cell moved and where. A handful of pixels in one
// column is a rasterisation wobble; a whole box is a real difference, and the owner
// needs to know which one they are looking at.
function describePixelDifference(left, right) {
  const a = PNG.sync.read(left);
  const b = PNG.sync.read(right);
  if (a.width !== b.width || a.height !== b.height) {
    return `size ${a.width}x${a.height} vs ${b.width}x${b.height}`;
  }
  let count = 0;
  let minX = a.width;
  let minY = a.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < a.height; y += 1) {
    for (let x = 0; x < a.width; x += 1) {
      const offset = (y * a.width + x) * 4;
      if (
        a.data[offset] === b.data[offset] &&
        a.data[offset + 1] === b.data[offset + 1] &&
        a.data[offset + 2] === b.data[offset + 2] &&
        a.data[offset + 3] === b.data[offset + 3]
      ) {
        continue;
      }
      count += 1;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (count === 0) return 'no differing pixel';
  return `${count} px in x=${minX}..${maxX}, y=${minY}..${maxY}`;
}

// The reference bound. A3 and A5 held the oracle to byte-equality, which holds on
// macOS -- the tree reports 16 PASS here -- but not in the pinned Linux CI container:
// glyph-edge rasterisation moves a few pixels between launches. PR #22 observed 1 of
// 268 cells over, at 6 px (x=117..117, y=32..40) in `original/button/button-square-md`;
// PR #23 observed 5 of 312 cells and 5 of 24 stage images over. The worst was 6 px in
// one 24,000 px cell. 16 is more than 2.5x that observation and still below the gate's
// own 24 px (0.1%) guard band, so the bound tolerates nothing the gate would call
// painted. It is wider than the fork's 8 px because the measurement is larger -- the
// reference's React 18/styled-components stack in the Linux container -- and macOS
// cannot reproduce that rasterisation, so it cannot be tightened here. A stage image is
// exactly the 4x5 grid: 20 cells of 200x120 in 800x600, so 320 px is 16 x 20, one rule
// rather than two numbers, 0.067% of 480,000.
const REFERENCE_CELL_PIXEL_BOUND = 16;
const REFERENCE_STAGE_PIXEL_BOUND = REFERENCE_CELL_PIXEL_BOUND * 20;

// Threshold 0 with antialiasing included counts every pixel whose bytes differ. The
// check's own setting (threshold 0.1, antialiased pixels skipped) reports 0 for this
// class of wobble, which is why the bound needs the stricter count; a real painted
// difference is far larger than either. Shared by A3, A4, A5, A7 and A8.
const STRICT_PIXELS = { threshold: 0, includeAA: true };

// One rule for A3, A5 and A7, so the gate A7 proves is the comparison A3 and A5 run: a
// bound is a count of differing pixels, and "over" is that count above it, nothing else.
function compareWithinReferenceBound(left, right, bound) {
  const { differingPixels } = comparePixels(left, right, STRICT_PIXELS);
  return { differingPixels, over: differingPixels > bound };
}

// The same rule for A4 and A8, so the fork bound's assertion and its mutation proof
// share one comparison.
function compareWithinForkBound(left, right, bound) {
  const { differingPixels } = comparePixels(left, right, STRICT_PIXELS);
  return { differingPixels, over: differingPixels > bound };
}

// A3: the reference is the oracle, so its cells are compared pixel by pixel against the
// documented reference bound. 4 pixel themes x 11 stages x cases.
async function compareReferenceCells(first, second) {
  let compared = 0;
  let worst = { count: 0, cell: null, box: null };
  const overBound = [];
  for (const theme of PIXEL_THEMES) {
    for (const stage of STAGES) {
      for (const entry of casesFor(stage)) {
        const left = first.cells.reference?.[theme]?.[stage]?.[entry.id];
        const right = second.cells.reference?.[theme]?.[stage]?.[entry.id];
        if (!left || !right) throw new Error(`missing reference cell ${theme}/${stage}/${entry.id}`);
        compared += 1;
        const { differingPixels, over } = compareWithinReferenceBound(left, right, REFERENCE_CELL_PIXEL_BOUND);
        if (differingPixels > worst.count) {
          worst = {
            count: differingPixels,
            cell: `${theme}/${stage}/${entry.id}`,
            box: describePixelDifference(left, right),
          };
        }
        if (!over) continue;
        overBound.push(`${theme}/${stage}/${entry.id}: ${differingPixels} px`);
        await writePair(path.join(diagnosticsRoot, 'determinism', 'reference', theme, stage), entry.id, left, right);
      }
    }
  }
  if (overBound.length > 0) {
    const shown = overBound.slice(0, 5).join(', ');
    throw new Error(
      `${overBound.length} of ${compared} reference cells differ by more than ${REFERENCE_CELL_PIXEL_BOUND} px: ${shown}${overBound.length > 5 ? ', …' : ''}; worst is ${worst.cell} (${worst.box}) — both copies are under ${relative(path.join(diagnosticsRoot, 'determinism'))}`
    );
  }
  return `${compared} PNGs, worst ${worst.count} px${worst.count > 0 ? ` in ${worst.cell}` : ''}`;
}

// A4: the fork is the subject, not the oracle. Its cells may differ by a few pixels
// between Chromium launches: the two sessions' probe tables, including geometry
// rounded to 0.01 px, are deep-equal (A1, A2), and the difference is one antialias
// column 14 px tall (235 against 255, a faint fringe on the cell background) on the
// outermost edge of a glyph/border run. The differing cells are `button-default`,
// `frame-window` and `tooltip-top` across themes; the set varies between runs while
// the geometric match does not, and the columns either side of the fringe are
// byte-identical, so no edge moved. A synthetic 1 px horizontal shift of the same cell
// differs by 390-470 px, 28-34x the observed count; a real layout move is nothing like
// this. 14 px is 0.058% of a 24,000 px cell, and 24 px (0.1%) is the gate's own guard
// band, so the bound tolerates nothing the gate would call painted. It is measured,
// not assumed, and the count is STRICT_PIXELS, declared above and shared by both. The
// reference bound is unaffected (A3/A5 stay at 16/320).
const FORK_CELL_PIXEL_BOUND = 24;

async function compareForkCells(first, second) {
  let compared = 0;
  let worst = { count: 0, cell: null, box: null };
  const overBound = [];
  for (const theme of PIXEL_THEMES) {
    for (const stage of STAGES) {
      for (const entry of casesFor(stage)) {
        const left = first.cells.fork?.[theme]?.[stage]?.[entry.id];
        const right = second.cells.fork?.[theme]?.[stage]?.[entry.id];
        if (!left || !right) throw new Error(`missing fork cell ${theme}/${stage}/${entry.id}`);
        compared += 1;
        const { differingPixels, over } = compareWithinForkBound(left, right, FORK_CELL_PIXEL_BOUND);
        if (differingPixels > worst.count) {
          worst = {
            count: differingPixels,
            cell: `${theme}/${stage}/${entry.id}`,
            box: describePixelDifference(left, right),
          };
        }
        if (over) {
          overBound.push(`${theme}/${stage}/${entry.id}: ${differingPixels} px`);
          await writePair(path.join(diagnosticsRoot, 'determinism', 'fork', theme, stage), entry.id, left, right);
        }
      }
    }
  }
  if (overBound.length > 0) {
    const shown = overBound.slice(0, 5).join(', ');
    throw new Error(
      `${overBound.length} of ${compared} fork cells differ by more than ${FORK_CELL_PIXEL_BOUND} px: ${shown}${overBound.length > 5 ? ', …' : ''}; worst is ${worst.cell} (${worst.box}) — both copies are under ${relative(path.join(diagnosticsRoot, 'determinism'))}`
    );
  }
  return `${compared} PNGs, worst ${worst.count} px${worst.count > 0 ? ` in ${worst.cell}` : ''}`;
}

// A5: the stage image is the grid of A3's cells, so it is held to the same per-cell rule
// scaled to the grid: REFERENCE_STAGE_PIXEL_BOUND.
async function compareStageImages(first, second) {
  let compared = 0;
  let worst = { count: 0, image: null, box: null };
  const overBound = [];
  for (const theme of PIXEL_THEMES) {
    for (const stage of STAGES) {
      const left = first.stageImages[theme]?.[stage];
      const right = second.stageImages[theme]?.[stage];
      if (!left || !right) throw new Error(`missing reference stage image ${theme}/${stage}`);
      compared += 1;
      const { differingPixels, over } = compareWithinReferenceBound(left, right, REFERENCE_STAGE_PIXEL_BOUND);
      if (differingPixels > worst.count) {
        worst = {
          count: differingPixels,
          image: `${theme}/${stage}`,
          box: describePixelDifference(left, right),
        };
      }
      if (!over) continue;
      overBound.push(`${theme}/${stage}: ${differingPixels} px`);
      await writePair(path.join(diagnosticsRoot, 'determinism', 'stage'), `${theme}-${stage}`, left, right);
    }
  }
  if (overBound.length > 0) {
    throw new Error(
      `${overBound.length} of ${compared} stage images differ by more than ${REFERENCE_STAGE_PIXEL_BOUND} px: ${overBound.join(', ')}; worst is ${worst.image} (${worst.box}) — both copies are under ${relative(path.join(diagnosticsRoot, 'determinism', 'stage'))}`
    );
  }
  return `${compared} PNGs, worst ${worst.count} px${worst.count > 0 ? ` in ${worst.image}` : ''}`;
}

// The live reference capture against the committed images, with the check's own
// comparator and the check's own tolerance: REFERENCE_DRIFT_TOLERANCE, the same 5% the
// gate applies. The committed images are recorded wherever `--record` runs (macOS today)
// while this may run in the pinned Linux container, so holding them to byte-equality
// here would fail exactly where the gate passes -- a proof step stricter than the gate
// it proves can never pass in CI. The reference's own bounds are proven in-run by A3 and
// A5, which compare two fresh sessions in this environment at REFERENCE_CELL_PIXEL_BOUND
// and REFERENCE_STAGE_PIXEL_BOUND. A stale baseline beyond the
// tolerance still fails, and names every image that is over it.
async function compareCommittedStageImages(collected) {
  let compared = 0;
  const above = [];
  let worst = { ratio: 0, image: null };
  for (const theme of PIXEL_THEMES) {
    for (const stage of STAGES) {
      const live = collected.stageImages[theme]?.[stage];
      if (!live) throw new Error(`missing reference stage image ${theme}/${stage}`);
      const baselineFile = path.join(referenceImageRoot, theme, `${stage}.png`);
      if (!existsSync(baselineFile)) {
        throw new SetupFailure(
          `committed reference image missing: ${relative(baselineFile)}`,
          'record the reference images first: node test/visual/harness/run.mjs --record'
        );
      }
      const { ratio } = comparePixels(live, await readFile(baselineFile));
      compared += 1;
      const image = `${theme}/${stage}`;
      if (ratio > worst.ratio) worst = { ratio, image };
      if (ratio <= REFERENCE_DRIFT_TOLERANCE) continue;
      above.push(`${image} ${(ratio * 100).toFixed(2)}%`);
      const directory = path.join(diagnosticsRoot, 'drift', theme);
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, `${stage}.live.png`), live);
    }
  }
  if (above.length > 0) {
    throw new Error(
      `${above.length} of ${compared} images are above the ${(REFERENCE_DRIFT_TOLERANCE * 100).toFixed(2)}% drift tolerance against ${relative(referenceImageRoot)}: ${above.join(', ')} — the committed images are stale beyond the tolerance; the live captures are under ${relative(path.join(diagnosticsRoot, 'drift'))}; if the reference changed on purpose, re-record it with node test/visual/harness/run.mjs --record`
    );
  }
  return `${compared} images, worst ${(worst.ratio * 100).toFixed(2)}%${worst.image ? ` in ${worst.image}` : ''}`;
}

// The fork's A4 bound must never be read as a tolerance for the oracle. Printed from A3
// and A5's results rather than asserted again, so it cannot claim a tighter reference
// bound than those two reported.
function printReferenceIdentity() {
  const bounded = ['A3', 'A5'].map((id) => results.find((result) => result.id === id));
  const failed = bounded.filter((result) => result && !result.ok).map((result) => result.id);
  if (failed.length === 0) {
    console.log(
      `REFERENCE: the oracle is within its documented bounds across the two fresh sessions: A3 cell PNGs <= ${REFERENCE_CELL_PIXEL_BOUND} px, A5 stage PNGs <= ${REFERENCE_STAGE_PIXEL_BOUND} px; the fork bound in A4 does not apply to it.`
    );
    return;
  }
  console.log(
    `REFERENCE: NOT within its documented bounds across the two fresh sessions (${failed.join(', ')} failed); the fork bound in A4 does not apply to the reference either.`
  );
}

// A7: the reference bound is a gate, not a description of what was measured. One real
// reference cell from the first session is copied, byte-identical, then altered on its
// red channel: 0 px and exactly REFERENCE_CELL_PIXEL_BOUND px pass, one pixel more fails,
// and a 10x10 block -- 100 px, 0.42% of the 24,000 px cell, an ordinary painted
// difference -- fails. It uses compareWithinReferenceBound, the function A3 and A5 use, so
// widening the bound without agreeing on these expectations fails here.
const A7_BLOCK = { x: 0, y: 0, width: 10, height: 10 };
const A7_BLOCK_PIXELS = A7_BLOCK.width * A7_BLOCK.height;

// Re-encode the decoded cell with `mutate` applied to its pixels. PNG.sync.write of an
// unmutated copy is pixel-identical to the source, which is what makes the 0 px case a
// statement about the comparator rather than about the encoder.
function alteredCell(source, mutate) {
  const decoded = PNG.sync.read(source);
  const data = Buffer.from(decoded.data);
  mutate(data, decoded.width, decoded.height);
  return PNG.sync.write({ width: decoded.width, height: decoded.height, data });
}

// The mutation table shared by A7 and A8: a byte-identical copy, a prefix of exactly
// `bound` altered pixels and one more, and the 10x10 block. Each expectation is a
// function of its bound, so widening a bound without agreeing on these fails its
// assertion.
function mutationCases(cell, bound, blockPixels) {
  // The red byte of a pixel at index i is i * 4; xor 0xff changes it whatever it held.
  const alterPixels = (count) => (data) => {
    for (let index = 0; index < count; index += 1) data[index * 4] ^= 0xff;
  };
  const alterBlock = (data, width) => {
    for (let y = A7_BLOCK.y; y < A7_BLOCK.y + A7_BLOCK.height; y += 1) {
      for (let x = A7_BLOCK.x; x < A7_BLOCK.x + A7_BLOCK.width; x += 1) {
        data[(y * width + x) * 4] ^= 0xff;
      }
    }
  };
  return [
    { name: 'identical copy', image: alteredCell(cell, () => {}), expected: 0, over: false },
    {
      name: `${bound} altered px`,
      image: alteredCell(cell, alterPixels(bound)),
      expected: bound,
      over: false,
    },
    {
      name: `${bound + 1} altered px`,
      image: alteredCell(cell, alterPixels(bound + 1)),
      expected: bound + 1,
      over: true,
    },
    {
      name: `${blockPixels} px block`,
      image: alteredCell(cell, (data, width) => alterBlock(data, width)),
      expected: blockPixels,
      over: true,
    },
  ];
}

function verifyMutationCases(cell, cases, bound, compare) {
  const observed = [];
  for (const item of cases) {
    const { differingPixels, over } = compare(cell, item.image, bound);
    if (differingPixels !== item.expected) {
      throw new Error(`${item.name}: ${differingPixels} differing px, expected ${item.expected}`);
    }
    if (over !== item.over) {
      throw new Error(
        `${item.name}: reported ${over ? 'over' : 'within'} the ${bound} px bound, expected ${item.over ? 'over' : 'within'}`
      );
    }
    observed.push(`${item.name} -> ${differingPixels} px ${over ? 'over' : 'within'}`);
  }
  return observed;
}

async function proveReferenceBound(first) {
  const theme = PIXEL_THEMES[0];
  const stage = STAGES[0];
  const entry = casesFor(stage)[0];
  const cell = first.cells.reference?.[theme]?.[stage]?.[entry.id];
  if (!cell) {
    throw new SetupFailure(`no first-session reference cell at ${theme}/${stage}/${entry.id} for A7 to mutate`);
  }

  const cases = mutationCases(cell, REFERENCE_CELL_PIXEL_BOUND, A7_BLOCK_PIXELS);
  const observed = verifyMutationCases(cell, cases, REFERENCE_CELL_PIXEL_BOUND, compareWithinReferenceBound);
  return `${theme}/${stage}/${entry.id}: ${observed.join(', ')}`;
}

// A8: the fork bound is a gate too. The same mutation table on a real fork cell,
// through compareWithinForkBound, the function A4 uses: 0 px and 24 altered px pass,
// 25 fails, and the 100 px block fails. The reference bound is untouched.
async function proveForkBound(first) {
  const theme = PIXEL_THEMES[0];
  const stage = STAGES[0];
  const entry = casesFor(stage)[0];
  const cell = first.cells.fork?.[theme]?.[stage]?.[entry.id];
  if (!cell) {
    throw new SetupFailure(`no first-session fork cell at ${theme}/${stage}/${entry.id} for A8 to mutate`);
  }

  const cases = mutationCases(cell, FORK_CELL_PIXEL_BOUND, A7_BLOCK_PIXELS);
  const observed = verifyMutationCases(cell, cases, FORK_CELL_PIXEL_BOUND, compareWithinForkBound);
  return `${theme}/${stage}/${entry.id}: ${observed.join(', ')}`;
}

// ---------------------------------------------------------------------------
// B. Mutation and isolation

// Both sides' flattened probe tables for one stage's cases in the current theme: the
// same reads, flattening and normalisation the check folds, reused rather than
// re-implemented.
async function readProbeTables(sides, ids) {
  const tables = { reference: {}, fork: {} };
  await Promise.all(
    SIDES.map(async (sideName) => {
      tables[sideName] = flattenProbes(await readProbes(sides[sideName].frame, ids), ids);
    })
  );
  return tables;
}

function chooseMutation(exceptions) {
  for (const entry of CASES) {
    const recorded = new Set(exceptions.cases?.[entry.id]?.computed ?? []);
    for (const candidate of MUTATIONS) {
      if (!recorded.has(candidate.key)) return { entry, ...candidate };
    }
  }
  return null;
}

async function proveMutation(session, exceptions) {
  const { sides } = session;
  const chosen = chooseMutation(exceptions);
  if (!chosen) {
    throw new SetupFailure(
      `every case records every mutation candidate under "computed" in ${relative(exceptionsFile)}; the self-test needs at least one unrecorded property`,
      `remove one of ${MUTATIONS.map((candidate) => candidate.key).join(', ')} from a case's exception, or add a case — do not widen the self-test`
    );
  }

  const { entry, key, css, value } = chosen;
  const ids = casesFor(entry.stage).map((candidate) => candidate.id);

  await check('B1', 'an unrecorded (case, property) pair exists to mutate', () => `${entry.id} ${key}`);

  await applyStage(sides, entry.stage);
  for (const sideName of SIDES) {
    await assertCaseIds(sides[sideName], ids);
  }
  await applyTheme(sides, MUTATION_THEME);
  await settle(sides);

  const before = await readProbeTables(sides, ids);
  const beforeValue = before.fork[entry.id][key];
  const beforeImage = await captureCase(sides.fork, entry);

  // The rule goes into the fork document only: a frame-scoped <style> element, with
  // !important so it beats the fork's classes. The reference document is never
  // touched -- that is what makes the unchanged reference numbers below evidence.
  const rule = `${caseSelector(entry.id)} [data-subject] { ${css}: ${value} !important; }`;
  await sides.fork.frame.addStyleTag({ content: rule });
  await settle(sides);

  const after = await readProbeTables(sides, ids);
  const afterImage = await captureCase(sides.fork, entry);

  mutation = {
    case: entry.id,
    stage: entry.stage,
    theme: MUTATION_THEME,
    key,
    property: css,
    before: beforeValue,
    after: value,
    rule,
  };
  console.log(
    `MUTATION ${entry.id} ${css}: ${JSON.stringify(beforeValue)} -> ${JSON.stringify(value)} (fork document only, theme ${MUTATION_THEME})`
  );

  await check('B2', `the injected rule reaches the fork probe for ${entry.id}`, () => {
    const observed = after.fork[entry.id][key];
    if (observed !== value) {
      throw new Error(`fork probe ${key} is ${JSON.stringify(observed)}, expected ${JSON.stringify(value)}`);
    }
    return `${key} = ${JSON.stringify(observed)}`;
  });

  // The verdict the check would reach: same comparator, same exception file, same
  // gate. Only the mutated case is observed, so the report cannot borrow the other
  // cases' recorded differences.
  await check('B3', 'applyExceptions fails the check on the mutated key and does not resolve it', () => {
    const differences = compareProbes(after.reference, after.fork)[entry.id].differing;
    const computed = {};
    for (const difference of differences) {
      computed[difference.key] = { reference: difference.reference, fork: difference.fork, themes: [MUTATION_THEME] };
    }
    const observation = {
      stage: entry.stage,
      computed,
      dom: {},
      a11y: { different: false, reference: null, fork: null, theme: null, themes: [], firstDifference: null },
      pixels: null,
    };
    const { unexpected, resolved } = applyExceptions({ [entry.id]: observation }, exceptions);

    const reported = (unexpected[entry.id]?.computed ?? []).find((item) => item.key === key);
    if (!reported) {
      const reportedKeys = Object.keys(computed).join(', ') || 'nothing';
      throw new Error(`applyExceptions did not report ${key} as unexpected for ${entry.id} (it reported ${reportedKeys})`);
    }
    if ((resolved[entry.id]?.computed ?? []).includes(key)) {
      throw new Error(`${key} is also reported as resolved for ${entry.id}`);
    }
    return `unexpected ${key}: reference ${JSON.stringify(reported.reference)}, fork ${JSON.stringify(reported.fork)}`;
  });

  await check('B4', 'the fork cell reacts in pixels while the reference probe records stay put', async () => {
    const { ratio, differingPixels } = comparePixels(beforeImage, afterImage);
    if (!(ratio > 0)) {
      throw new Error(`the fork cell ${entry.id} is unchanged: 0 differing pixels with ${key} = ${value}`);
    }
    const moved = ids.filter(
      (id) => JSON.stringify(before.reference[id]) !== JSON.stringify(after.reference[id])
    );
    if (moved.length > 0) {
      throw new Error(`the mutation moved the reference document's numbers for ${moved.join(', ')}`);
    }
    await mkdir(path.join(diagnosticsRoot, 'mutation'), { recursive: true });
    await writeFile(path.join(diagnosticsRoot, 'mutation', `${entry.id}-before.png`), beforeImage);
    await writeFile(path.join(diagnosticsRoot, 'mutation', `${entry.id}-after.png`), afterImage);
    return `${differingPixels} px (${(ratio * 100).toFixed(2)}%) changed in the fork cell; ${ids.length} reference records byte-identical`;
  });
}

// ---------------------------------------------------------------------------
// C. Isolation structure

async function proveIsolationStructure({ sides }) {
  const theme = 'blue';
  await applyTheme(sides, theme);

  await check('C1', 'only the fork document carries the data-theme attribute', async () => {
    const forkTheme = await sides.fork.frame.evaluate(() => document.documentElement.dataset.theme ?? null);
    if (forkTheme !== theme) {
      throw new Error(`fork documentElement.dataset.theme is ${JSON.stringify(forkTheme)}, expected ${JSON.stringify(theme)}`);
    }
    const reference = await sides.reference.frame.evaluate(() => ({
      present: document.documentElement.hasAttribute('data-theme'),
      value: document.documentElement.getAttribute('data-theme'),
    }));
    if (reference.present) {
      throw new Error(`the reference documentElement carries data-theme=${JSON.stringify(reference.value)}`);
    }
    return `fork data-theme=${theme}; reference has no data-theme`;
  });

  await check('C2', 'the frames are different documents, each with exactly one #root', async () => {
    if (sides.reference.frame === sides.fork.frame) {
      throw new Error('both sides resolved to the same Frame object');
    }

    // Two writes to two documents: if the frames shared a documentElement, the second
    // mark would overwrite the first and both reads would return it.
    const marks = { reference: randomUUID(), fork: randomUUID() };
    try {
      for (const sideName of SIDES) {
        await sides[sideName].frame.evaluate((mark) => {
          document.documentElement.dataset.selfTestRoot = mark;
        }, marks[sideName]);
      }
      const observed = {};
      for (const sideName of SIDES) {
        observed[sideName] = await sides[sideName].frame.evaluate(
          () => document.documentElement.dataset.selfTestRoot ?? null
        );
      }
      for (const sideName of SIDES) {
        if (observed[sideName] !== marks[sideName]) {
          throw new Error(
            `${sideName} documentElement is not its own document: the mark read back as ${JSON.stringify(observed[sideName])}`
          );
        }
      }
    } finally {
      for (const sideName of SIDES) {
        await sides[sideName].frame
          .evaluate(() => {
            delete document.documentElement.dataset.selfTestRoot;
          })
          .catch(() => {});
      }
    }

    const roots = {};
    for (const sideName of SIDES) {
      roots[sideName] = await sides[sideName].frame.evaluate(() => document.querySelectorAll('#root').length);
    }
    for (const sideName of SIDES) {
      if (roots[sideName] !== 1) {
        throw new Error(`${sideName} document has ${roots[sideName]} #root elements, expected exactly 1`);
      }
    }
    return 'different Frame objects and document roots; 1 #root each';
  });
}

// ---------------------------------------------------------------------------
// D. The pixel budget

// The gate's pixel bound has two parts: a case with a recorded maximum gets that maximum
// plus PIXEL_PLATFORM_TOLERANCE, and a case with no recorded maximum gets PIXEL_FLOOR_RATIO
// (24 px of a 24,000 px cell). These are assertions on the gate's own function, with no
// browser, no capture and no baseline: one synthetic observation per case, against an
// exception object (D3's pixels come from a real fork cell altered on disk).
//
// D runs in two modes. When the exception file records a pixel maximum, D uses that case
// and its recorded maximum, exactly as the gate would. When the file records none -- the
// parity state, and the intended permanent one -- D supplies a representative recorded
// maximum on a real case id and passes a synthetic exception object to the gate instead.
// Neither mode weakens the proof: D asserts the arithmetic applyExceptions performs on a
// recorded maximum, not what this fork currently measures, so an empty file removes an
// input, not an assertion.
const SELF_TEST_RECORDED_MAX = 0.043;

// A flattened bevel record for D4, with all four sides settable through the top one. The
// probe's own `normalise` collapses the styles and colours of a zero-width bevel, so the
// assertion below builds the two shapes that rule has to tell apart: no painted side, and
// exactly one.
const BEVEL_TEST_SIDES = ['Top', 'Right', 'Bottom', 'Left'];

function bevelRecord({ topWidth = '0px', style = 'none', colour = 'rgb(10, 10, 10)' }) {
  const record = {};
  for (const side of BEVEL_TEST_SIDES) {
    record[`bevel.border${side}Width`] = side === 'Top' ? topWidth : '0px';
    record[`bevel.border${side}Style`] = style;
    record[`bevel.border${side}Color`] = colour;
  }
  return record;
}

const differingRecordKeys = (left, right) =>
  Object.keys(left)
    .filter((key) => JSON.stringify(left[key]) !== JSON.stringify(right[key]))
    .sort();

function pixelObservation(stage, ratio, { differingPixels = Math.round(ratio * 24000), totalPixels = 24000 } = {}) {
  return {
    stage,
    computed: {},
    dom: {},
    a11y: { different: false, reference: null, fork: null, theme: null, themes: [], firstDifference: null },
    pixels: { ratio, differingPixels, totalPixels, byTheme: {} },
  };
}

async function provePixelBudget(exceptions, cells) {
  const recordedCase = Object.keys(exceptions.cases)
    .sort()
    .find((id) => (exceptions.cases[id].maxDiffRatio ?? 0) > 0);

  // With no recorded maximum to read, the case and its maximum are supplied here and the
  // gate is handed a synthetic exception object rather than the file. Any value above 0
  // exercises the same arithmetic.
  const synthetic = !recordedCase;
  const caseId = recordedCase ?? CASES[0].id;
  const recorded = synthetic ? SELF_TEST_RECORDED_MAX : exceptions.cases[caseId].maxDiffRatio;
  const file = synthetic ? { cases: { [caseId]: { maxDiffRatio: recorded } } } : exceptions;
  const note = synthetic
    ? ` (synthetic ${(recorded * 100).toFixed(2)}% entry: the exception file records no pixel maximum)`
    : '';

  const allowed = recorded + PIXEL_PLATFORM_TOLERANCE;
  const stage = CASES.find((entry) => entry.id === caseId)?.stage ?? 'default';
  const observe = (ratio, from = file) => applyExceptions({ [caseId]: pixelObservation(stage, ratio) }, from);

  await check(
    'D1',
    `the measured CI overshoot on ${caseId} passes inside the ${(PIXEL_PLATFORM_TOLERANCE * 100).toFixed(2)}% budget${note}`,
    () => {
      const ratio = recorded + 0.0035;
      const { unexpected } = observe(ratio);
      if (unexpected[caseId]) {
        throw new Error(
          `${(ratio * 100).toFixed(2)}% was reported unexpected against ${(allowed * 100).toFixed(2)}% (recorded ${(recorded * 100).toFixed(2)}% + budget)`
        );
      }
      return `${(ratio * 100).toFixed(2)}% <= ${(allowed * 100).toFixed(2)}%`;
    }
  );

  await check(
    'D2',
    `the boundary passes and one tenth of a point above it fails${note}`,
    () => {
      const atBoundary = observe(allowed);
      if (atBoundary.unexpected[caseId]) {
        throw new Error(`the boundary ${(allowed * 100).toFixed(2)}% was reported unexpected; the recorded maximum is inclusive`);
      }
      const ratio = allowed + 0.001;
      const over = observe(ratio).unexpected[caseId];
      if (!over?.pixels) {
        throw new Error(`${(ratio * 100).toFixed(2)}% was not reported as an unexpected pixel difference`);
      }
      if (over.pixels.maxDiffRatio !== recorded || over.pixels.allowedRatio !== allowed) {
        throw new Error(
          `the unexpected entry carries recorded ${over.pixels.maxDiffRatio} and allowed ${over.pixels.allowedRatio}, expected ${recorded} and ${allowed}`
        );
      }
      return `${(allowed * 100).toFixed(2)}% passes, ${(ratio * 100).toFixed(2)}% fails against recorded ${(recorded * 100).toFixed(2)}% + budget`;
    }
  );

  // The same file with this case's entry removed: a case with no recorded pixel maximum gets
  // the 24 px floor, so a real difference of exactly 24 px passes (and must be reported in
  // withinFloor), 25 px fails, and a 10x10 block (100 px, 0.42%) fails. The mutations run
  // through comparePixels with the gate's default options and are fed to applyExceptions.
  const withoutEntry = { cases: { ...file.cases } };
  delete withoutEntry.cases[caseId];

  await check(
    'D3',
    `${caseId} without an exception entry passes up to the ${(PIXEL_FLOOR_RATIO * 100).toFixed(2)}% floor and fails above it`,
    () => {
      const floorPixels = Math.round(PIXEL_FLOOR_RATIO * 24000);
      const theme = PIXEL_THEMES[0];
      const cell = cells?.fork?.[theme]?.[stage]?.[caseId];
      if (!cell) {
        throw new SetupFailure(`no first-session fork cell at ${theme}/${stage}/${caseId} for D3 to mutate`);
      }
      const mutations = Object.fromEntries(
        mutationCases(cell, floorPixels, A7_BLOCK_PIXELS).map((item) => [item.name, item])
      );
      const floorImage = mutations[`${floorPixels} altered px`].image;
      const overImage = mutations[`${floorPixels + 1} altered px`].image;
      const blockImage = mutations[`${A7_BLOCK_PIXELS} px block`].image;
      const apply = (comparison) =>
        applyExceptions({ [caseId]: pixelObservation(stage, comparison.ratio, comparison) }, withoutEntry);

      const floorComparison = comparePixels(cell, floorImage);
      if (floorComparison.differingPixels !== floorPixels) {
        throw new Error(`${floorPixels} altered px: comparator counted ${floorComparison.differingPixels} px`);
      }
      const floorResult = apply(floorComparison);
      if (floorResult.unexpected[caseId]) {
        throw new Error(
          `${floorPixels} altered px was reported unexpected against allowed ${floorResult.unexpected[caseId].pixels?.allowedRatio}`
        );
      }
      const reportedFloor = floorResult.withinFloor[caseId];
      if (!reportedFloor) {
        throw new Error(`${floorPixels} altered px passed but was not reported in withinFloor`);
      }
      if (reportedFloor.pixels.differingPixels !== floorPixels) {
        throw new Error(
          `withinFloor carries ${reportedFloor.pixels.differingPixels} differing px, expected ${floorPixels}`
        );
      }
      if (reportedFloor.pixels.maxDiffRatio !== 0 || reportedFloor.pixels.allowedRatio !== PIXEL_FLOOR_RATIO) {
        throw new Error(
          `withinFloor carries recorded ${reportedFloor.pixels.maxDiffRatio} and allowed ${reportedFloor.pixels.allowedRatio}, expected 0 and ${PIXEL_FLOOR_RATIO}`
        );
      }

      const overComparison = comparePixels(cell, overImage);
      if (overComparison.differingPixels !== floorPixels + 1) {
        throw new Error(
          `${floorPixels + 1} altered px: comparator counted ${overComparison.differingPixels} px`
        );
      }
      const over = apply(overComparison).unexpected[caseId]?.pixels;
      if (!over) {
        throw new Error(`${floorPixels + 1} altered px was not reported as an unexpected pixel difference`);
      }
      if (over.maxDiffRatio !== 0 || over.allowedRatio !== PIXEL_FLOOR_RATIO) {
        throw new Error(
          `${floorPixels + 1} altered px carries recorded ${over.maxDiffRatio} and allowed ${over.allowedRatio}, expected 0 and ${PIXEL_FLOOR_RATIO}`
        );
      }

      const blockComparison = comparePixels(cell, blockImage);
      if (blockComparison.differingPixels !== A7_BLOCK_PIXELS) {
        throw new Error(
          `${A7_BLOCK_PIXELS} px block: comparator counted ${blockComparison.differingPixels} px`
        );
      }
      const blockOver = apply(blockComparison).unexpected[caseId]?.pixels;
      if (!blockOver) {
        throw new Error(
          `${A7_BLOCK_PIXELS} px block was not reported as an unexpected pixel difference`
        );
      }
      return `${floorPixels} altered px passes within floor (24 px in withinFloor = ${(floorComparison.ratio * 100).toFixed(2)}%), ${floorPixels + 1} fails (maxDiffRatio 0, allowed ${(PIXEL_FLOOR_RATIO * 100).toFixed(2)}%), ${A7_BLOCK_PIXELS} px block fails (${(blockComparison.ratio * 100).toFixed(2)}%)`;
    }
  );

  // The normalisation D4 proves is the probe's own, not a copy of it: the two records
  // below differ exactly where the fork's preflight (`border: 0 solid`) and the
  // reference's element-only reset do, on a bevel that paints nothing either way.
  await check('D4', 'a zero-width bevel normalises equal while a painted one still differs', () => {
    const unpainted = differingRecordKeys(
      normalise(bevelRecord({ style: 'none', colour: 'rgb(10, 10, 10)' })),
      normalise(bevelRecord({ style: 'solid', colour: 'rgb(198, 198, 198)' }))
    );
    if (unpainted.length > 0) {
      throw new Error(`the two unpainted bevels still differ on ${unpainted.join(', ')}`);
    }

    // The same pair with the top width at 2px on one side only: the rule must not run for
    // either side, so that border's width, style and colour all stay compared.
    const painted = differingRecordKeys(
      normalise(bevelRecord({ style: 'none', colour: 'rgb(10, 10, 10)' })),
      normalise(bevelRecord({ topWidth: '2px', style: 'solid', colour: 'rgb(198, 198, 198)' }))
    );
    for (const key of ['bevel.borderTopWidth', 'bevel.borderTopStyle']) {
      if (!painted.includes(key)) {
        throw new Error(`${key} is no longer compared when the border paints (differing: ${painted.join(', ') || 'nothing'})`);
      }
    }
    return `0 keys on the unpainted pair, ${painted.length} on the painted one, ${painted.join(', ')}`;
  });
}

// ---------------------------------------------------------------------------
// Diagnostics and the run

async function writeDiagnostics() {
  const passed = results.filter((result) => result.ok).length;
  await mkdir(diagnosticsRoot, { recursive: true });
  await writeFile(
    diagnosticsFile,
    `${JSON.stringify(
      {
        assertions: results,
        pass: passed,
        fail: results.length - passed,
        mutation,
      },
      null,
      2
    )}\n`
  );
}

async function main() {
  if (!existsSync(exceptionsFile)) {
    throw new SetupFailure(
      `no exception file: ${relative(exceptionsFile)}`,
      'record the current fork differences first: node test/visual/harness/run.mjs --record'
    );
  }
  const exceptions = await loadExceptions(exceptionsFile);

  // Diagnostics describe one run: stale images from an earlier run must not be read as
  // this one's evidence.
  for (const name of ['determinism', 'drift', 'mutation']) {
    await rm(path.join(diagnosticsRoot, name), { recursive: true, force: true });
  }

  // One build for every session: the sessions differ in browser, context and page,
  // which is what determinism is about. A rebuild would only add build time.
  const build = buildAll();

  const first = await withSession((session) => collectSession(session), { build });
  const second = await withSession((session) => collectSession(session), { build });

  await check('A1', 'reference probe tables are deep-equal between two fresh sessions', () => {
    const left = first.probes.reference;
    const right = second.probes.reference;
    if (JSON.stringify(left) !== JSON.stringify(right)) {
      const where = firstProbeDifference(left, right) ?? 'the table map key order';
      throw new Error(`first difference at ${where}`);
    }
    return `${countProbeRecords(left)} records, ${Object.keys(left).length} themes`;
  });

  await check('A2', 'fork probe tables are deep-equal between two fresh sessions', () => {
    const left = first.probes.fork;
    const right = second.probes.fork;
    if (JSON.stringify(left) !== JSON.stringify(right)) {
      const where = firstProbeDifference(left, right) ?? 'the table map key order';
      throw new Error(`first difference at ${where}`);
    }
    return `${countProbeRecords(left)} records, ${Object.keys(left).length} themes`;
  });

  await check(
    'A3',
    `reference cell PNGs differ by at most ${REFERENCE_CELL_PIXEL_BOUND} px per cell between two fresh sessions`,
    () => compareReferenceCells(first, second)
  );

  await check(
    'A4',
    `fork cell PNGs differ by at most ${FORK_CELL_PIXEL_BOUND} px per cell between two fresh sessions`,
    () => compareForkCells(first, second)
  );

  await check(
    'A5',
    `reference stage PNGs differ by at most ${REFERENCE_STAGE_PIXEL_BOUND} px per image between two fresh sessions`,
    () => compareStageImages(first, second)
  );

  printReferenceIdentity();

  await check(
    'A6',
    `the committed reference images are within the ${(REFERENCE_DRIFT_TOLERANCE * 100).toFixed(2)}% drift tolerance`,
    () => compareCommittedStageImages(first)
  );

  // A7 uses the first session's own reference cell: the bound is proven against a real
  // capture from this environment, not a synthetic grid.
  await check('A7', 'a mutated reference cell above the bound still fails', () => proveReferenceBound(first));

  // A8 uses the first session's own fork cell, the same way, and proves A4's bound.
  await check('A8', 'a mutated fork cell above the bound still fails', () => proveForkBound(first));

  // One more session for B and C: the mutation has to leave the determinism sessions
  // untouched, and the documents are cheaper to prove than to collect.
  await withSession(async (session) => {
    await proveMutation(session, exceptions);
    await proveIsolationStructure(session);
  }, { build });

  await provePixelBudget(exceptions, first.cells);

  return { passed: results.filter((result) => result.ok).length, failed: results.filter((result) => !result.ok).length };
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  main()
    .then(async ({ passed, failed }) => {
      await writeDiagnostics();
      console.log(`SELF-TEST: ${passed} PASS, ${failed} FAIL`);
      console.log(`diagnostics: ${relative(diagnosticsFile)}`);
      process.exitCode = failed === 0 ? 0 : 1;
    })
    .catch((error) => {
      const hint = error?.hint ?? hintFor(error);
      const label = error instanceof SetupFailure ? 'self-test setup error' : 'self-test setup error (unexpected)';
      console.error(`${label}: ${error.message}`);
      if (hint) console.error(`fix: ${hint}`);
      if (!(error instanceof SetupFailure) && error.stack) console.error(error.stack);
      process.exitCode = 2;
    });
}
