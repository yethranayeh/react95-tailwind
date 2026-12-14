// The report: one JSON file for machines and one markdown file for a person. Values
// are kept side by side (reference next to fork) because the reader is R95-6, who has
// to decide whether a difference is a port bug or an accepted gap.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PIXEL_FLOOR_RATIO, PIXEL_PLATFORM_TOLERANCE } from './compare.mjs';

const pct = (value) => `${((value ?? 0) * 100).toFixed(2)}%`;

// The pixel bound a case was measured against is two numbers: the maximum recorded in
// the exception file and the cross-platform budget added to it (compare.mjs). They are
// printed together so a failure shows both the drift and the room it was given.
const pixelAllowed = (pixels) => pixels.allowedRatio ?? pixels.maxDiffRatio ?? 0;

const pixelBoundParts = (pixels) => {
  const recorded = pixels.maxDiffRatio ?? 0;
  const allowed = pixelAllowed(pixels);
  if (recorded > 0 && allowed > recorded) {
    return `${pct(allowed)} (recorded ${pct(recorded)} + ${pct(PIXEL_PLATFORM_TOLERANCE)} platform budget)`;
  }
  if (recorded === 0 && allowed > 0) {
    return `${pct(allowed)} (floor, no recorded maximum)`;
  }
  return pct(allowed);
};

const pixelBoundDetail = (pixels) => `at most ${pixelBoundParts(pixels)}`;

const SURFACES = ['computed', 'dom', 'a11y', 'pixels'];

function surfaceList(entry) {
  return SURFACES.filter((surface) => {
    if (surface === 'computed') return entry.computed.length > 0;
    if (surface === 'dom') return entry.dom.length > 0;
    if (surface === 'a11y') return entry.a11y === true;
    return entry.pixels !== null && entry.pixels !== undefined && entry.pixels.ratio > 0;
  });
}

function countBySurface(unexpected) {
  const counts = { computed: 0, dom: 0, a11y: 0, pixels: 0 };
  for (const entry of Object.values(unexpected)) {
    if (entry.computed.length > 0) counts.computed += 1;
    if (entry.dom.length > 0) counts.dom += 1;
    if (entry.a11y) counts.a11y += 1;
    if (entry.pixels) counts.pixels += 1;
  }
  return counts;
}

// Every recorded (owner, surface, property) triple with the number of cases behind it:
// this is the table R95-6 works down.
function knownDifferences(exceptions) {
  const groups = new Map();
  const add = (owner, surface, property, id) => {
    const key = `${owner}\u0000${surface}\u0000${property}`;
    if (!groups.has(key)) groups.set(key, { owner, surface, property, cases: new Set(), ratios: [] });
    groups.get(key).cases.add(id);
  };
  const owners = new Map();

  for (const id of Object.keys(exceptions.cases).sort()) {
    const entry = exceptions.cases[id];
    owners.set(entry.owner, (owners.get(entry.owner) ?? 0) + 1);
    for (const key of entry.computed ?? []) add(entry.owner, 'computed', key, id);
    for (const entryPath of entry.dom ?? []) add(entry.owner, 'dom', entryPath, id);
    if (entry.a11y) add(entry.owner, 'a11y', 'snapshot', id);
    if ((entry.maxDiffRatio ?? 0) > 0) {
      const key = `${entry.owner}\u0000pixels\u0000pixels.maxDiffRatio`;
      if (!groups.has(key)) {
        groups.set(key, {
          owner: entry.owner,
          surface: 'pixels',
          property: 'pixels.maxDiffRatio',
          cases: new Set(),
          ratios: [],
        });
      }
      groups.get(key).cases.add(id);
      groups.get(key).ratios.push(entry.maxDiffRatio);
    }
  }

  const rows = [...groups.values()]
    .map((group) => ({
      owner: group.owner,
      surface: group.surface,
      property: group.property,
      // A pixel row carries the recorded tolerance range and the effective range the
      // platform budget makes of it: the property is the same for every case but the
      // maximum is not, and the gate applies recorded + budget.
      propertyWithRange:
        group.ratios.length > 0
          ? `${group.property} (${pct(Math.min(...group.ratios) + PIXEL_PLATFORM_TOLERANCE)}–${pct(Math.max(...group.ratios) + PIXEL_PLATFORM_TOLERANCE)}, recorded ${pct(Math.min(...group.ratios))}–${pct(Math.max(...group.ratios))} + ${pct(PIXEL_PLATFORM_TOLERANCE)} budget)`
          : group.property,
      cases: group.cases.size,
    }))
    .sort(
      (a, b) =>
        a.owner.localeCompare(b.owner) ||
        a.surface.localeCompare(b.surface) ||
        a.property.localeCompare(b.property)
    );

  return {
    rows,
    owners: [...owners.entries()].map(([owner, cases]) => ({ owner, cases })).sort((a, b) => a.owner.localeCompare(b.owner)),
  };
}

export function buildReport({
  parameters,
  observations,
  exceptions,
  unexpected,
  resolved,
  withinFloor = {},
  drift,
}) {
  const caseIds = Object.keys(observations).sort();
  const known = knownDifferences(exceptions ?? { cases: {} });
  const unexpectedBySurface = countBySurface(unexpected);

  let computedKeys = 0;
  let domPaths = 0;
  let a11yCases = 0;
  let pixelCases = 0;
  for (const id of caseIds) {
    const observation = observations[id];
    computedKeys += Object.keys(observation.computed).length;
    domPaths += Object.keys(observation.dom).length;
    if (observation.a11y.different) a11yCases += 1;
    if ((observation.pixels?.ratio ?? 0) > 0) pixelCases += 1;
  }

  const cases = caseIds.map((id) => {
    const observation = observations[id];
    const record = exceptions?.cases?.[id];
    const resolvedEntry = resolved[id];
    return {
      id,
      stage: observation.stage,
      owner: record?.owner ?? null,
      computed: Object.keys(observation.computed).sort(),
      dom: Object.keys(observation.dom).sort(),
      a11y: observation.a11y.different,
      pixelRatio: observation.pixels?.ratio ?? 0,
      // Recorded for the focused cases: both sides were asserted to match
      // :focus-visible at capture time, per side, because focus is per document.
      focusVisible: observation.pixels?.focusVisible ?? null,
      unexpected: Object.hasOwn(unexpected, id) ? surfaceList(unexpected[id]) : [],
      resolved: resolvedEntry ? surfaceList({ ...resolvedEntry, pixels: null }) : [],
    };
  });

  const summary = {
    cases: caseIds.length,
    stages: parameters.stages.length,
    themes: parameters.themes.length,
    pixelThemes: parameters.pixelThemes.length,
    computedKeys,
    computedCases: cases.filter((entry) => entry.computed.length > 0).length,
    domPaths,
    domCases: cases.filter((entry) => entry.dom.length > 0).length,
    a11yCases,
    pixelCases,
    unexpected: { total: Object.keys(unexpected).length, bySurface: unexpectedBySurface },
    resolved: {
      total: Object.keys(resolved).length,
      computed: Object.values(resolved).reduce((sum, entry) => sum + entry.computed.length, 0),
      dom: Object.values(resolved).reduce((sum, entry) => sum + entry.dom.length, 0),
      a11y: Object.values(resolved).filter((entry) => entry.a11y).length,
    },
    withinFloor: {
      cases: Object.keys(withinFloor).length,
      totalDifferingPixels: Object.values(withinFloor).reduce(
        (sum, entry) => sum + (entry.pixels?.differingPixels ?? 0),
        0
      ),
      worstRatio: Object.values(withinFloor).reduce(
        (worst, entry) => Math.max(worst, entry.pixels?.ratio ?? 0),
        0
      ),
    },
    recorded: {
      cases: Object.keys(exceptions?.cases ?? {}).length,
      owners: known.owners,
    },
    drift: {
      worstRatio: drift.reduce((worst, entry) => Math.max(worst, entry.ratio ?? 0), 0),
      failed: drift.filter((entry) => entry.status === 'failed').length,
    },
  };

  return {
    parameters,
    summary,
    cases,
    unexpected,
    resolved,
    withinFloor,
    knownDifferences: known,
    drift,
  };
}

function table(header, rows) {
  const lines = [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
  ];
  for (const row of rows) {
    lines.push(`| ${row.map((cell) => String(cell).replaceAll('|', '\\|')).join(' | ')} |`);
  }
  return lines;
}

function unexpectedRows(report) {
  const rows = [];
  for (const id of Object.keys(report.unexpected).sort()) {
    const entry = report.unexpected[id];
    for (const item of entry.computed) {
      rows.push([id, 'computed', item.key, JSON.stringify(item.reference), JSON.stringify(item.fork)]);
    }
    for (const item of entry.dom) {
      rows.push([
        id,
        'dom',
        item.path,
        item.reference === null ? '(absent)' : String(item.reference),
        item.fork === null ? '(absent)' : String(item.fork),
      ]);
    }
    if (entry.a11y) {
      rows.push([
        id,
        'a11y',
        'snapshot',
        JSON.stringify(entry.a11y.firstDifference?.[0] ?? '(differs)'),
        JSON.stringify(entry.a11y.firstDifference?.[1] ?? '(differs)'),
      ]);
    }
    if (entry.pixels) {
      rows.push([
        id,
        'pixels',
        'ratio',
        `${pct(entry.pixels.ratio)} (${entry.pixels.differingPixels}/${entry.pixels.totalPixels} px)`,
        pixelBoundDetail(entry.pixels),
      ]);
    }
  }
  return rows;
}

function resolvedRows(report) {
  const rows = [];
  for (const id of Object.keys(report.resolved).sort()) {
    const entry = report.resolved[id];
    const items = [
      ...entry.computed.map((key) => `computed:${key}`),
      ...entry.dom.map((entryPath) => `dom:${entryPath}`),
      ...(entry.a11y ? ['a11y:snapshot'] : []),
    ];
    if (items.length === 0) continue;
    rows.push([
      id,
      entry.owner ?? '-',
      entry.missingCase ? 'case no longer observed' : 'matches the reference again',
      items.join(', '),
    ]);
  }
  return rows;
}

function markdown(report) {
  const { parameters, summary } = report;
  const lines = [];

  lines.push('# Visual comparison: fork vs react95@4.0.0');
  lines.push('');
  lines.push(
    'Both sides captured in one Chromium process, in two same-origin iframes. The reference (react95@4.0.0) is the oracle.'
  );
  lines.push('');

  lines.push('## Run parameters');
  lines.push('');
  lines.push(
    ...table(
      ['Parameter', 'Value'],
      [
        ['Comparison themes', `${parameters.themes.length} (${parameters.themes.join(', ')})`],
        ['Pixel themes', `${parameters.pixelThemes.length} (${parameters.pixelThemes.join(', ')})`],
        ['Stages', parameters.stages.join(', ')],
        ['Cases', `${parameters.cases.length} (${parameters.cases.join(', ')})`],
        ['Chromium', parameters.browserVersion ?? 'unknown'],
        ['deviceScaleFactor', parameters.deviceScaleFactor],
        ['Mode', parameters.recorded ? 'record (baselines and exceptions written)' : 'check'],
        ['Reference-image tolerance', pct(parameters.maxDriftRatio)],
        ['Exception file', parameters.exceptionsFile],
      ]
    )
  );
  lines.push('');

  lines.push('## Counts');
  lines.push('');
  lines.push(
    ...table(
      ['Surface', 'Differing', 'Cases', 'Unexpected'],
      [
        ['Computed styles', `${summary.computedKeys} keys`, summary.computedCases, summary.unexpected.bySurface.computed],
        ['DOM', `${summary.domPaths} paths`, summary.domCases, summary.unexpected.bySurface.dom],
        ['Accessibility', `${summary.a11yCases} snapshots differ`, summary.a11yCases, summary.unexpected.bySurface.a11y],
        ['Pixels', `${summary.pixelCases} cases paint differently`, summary.pixelCases, summary.unexpected.bySurface.pixels],
      ]
    )
  );
  lines.push('');
  lines.push(
    `Unexpected cases: ${summary.unexpected.total}. Resolved recorded items: ${summary.resolved.total} cases (${summary.resolved.computed} computed keys, ${summary.resolved.dom} DOM paths, ${summary.resolved.a11y} a11y). Known differences recorded: ${summary.recorded.cases} cases.`
  );
  lines.push('');

  lines.push('## Unexpected differences');
  lines.push('');
  const rows = unexpectedRows(report);
  if (rows.length === 0) {
    lines.push('None. Every observed difference is recorded in the exception file.');
  } else {
    lines.push(...table(['case', 'surface', 'property', 'reference', 'fork'], rows));
  }
  lines.push('');

  lines.push('## Within the pixel floor');
  lines.push('');
  lines.push(
    `Unrecorded pixel differences within the ${pct(PIXEL_FLOOR_RATIO)} (24 px) floor. They pass, but are listed so a creeping change stays visible.`
  );
  lines.push('');
  const floorRows = Object.keys(report.withinFloor ?? {})
    .sort()
    .map((id) => {
      const entry = report.withinFloor[id];
      const pixels = entry.pixels;
      return [
        id,
        entry.stage,
        `${pixels.differingPixels}/${pixels.totalPixels} px`,
        pct(pixels.ratio),
        pct(pixels.allowedRatio),
      ];
    });
  if (floorRows.length === 0) {
    lines.push('None.');
  } else {
    lines.push(...table(['case', 'stage', 'differing', 'ratio', 'allowed'], floorRows));
  }
  lines.push('');

  lines.push('## Resolved exceptions to remove');
  lines.push('');
  const removed = resolvedRows(report);
  if (removed.length === 0) {
    lines.push('None. Every recorded difference is still present.');
  } else {
    lines.push(...table(['case', 'owner', 'why', 'items that no longer differ'], removed));
    lines.push('');
    lines.push(`Edit ${parameters.exceptionsFile} and delete the listed items.`);
  }
  lines.push('');

  lines.push('## Known differences (owner)');
  lines.push('');
  if (report.knownDifferences.rows.length === 0) {
    lines.push('None recorded.');
  } else {
    lines.push(
      ...table(
        ['owner', 'surface', 'property', 'cases'],
        report.knownDifferences.rows.map((row) => [row.owner, row.surface, row.propertyWithRange, row.cases])
      )
    );
    lines.push('');
    lines.push(
      ...report.knownDifferences.owners.map((entry) => `- ${entry.owner} owns ${entry.cases} recorded cases.`)
    );
  }
  lines.push('');

  lines.push('## Reference drift');
  lines.push('');
  lines.push(
    `Live reference capture compared with the committed images under test/visual/baselines/reference. Tolerance ${pct(parameters.maxDriftRatio)}: they are captured on macOS and CI runs in the Linux container.`
  );
  lines.push('');
  lines.push(
    ...table(
      ['theme', 'stage', 'baseline', 'drift', 'status'],
      report.drift.map((entry) => [
        entry.theme,
        entry.stage,
        entry.baseline,
        entry.ratio === null ? '-' : pct(entry.ratio),
        entry.status,
      ])
    )
  );
  lines.push('');

  lines.push('## Legend');
  lines.push('');
  lines.push(
    'Layer flattening (computed styles): the bevel (border widths, styles, colours, `border-radius` and box-shadow) is read from the element when its `border-top-width` is not `0px`, otherwise from `::before`. The focus ring (outline) is read from the element when its `outline-style` is not `none`, otherwise from `::after`. `bevelLayer` and `focusLayer` are recorded but not compared: they are expected to differ, and the pixel gate proves that moving a layer did not change what is painted.'
  );
  lines.push('');
  lines.push(
    '`border-radius` is compared on the bevel layer. It was read only in the first version of this harness, so a radius-only difference relied on the pixel surface; it now fails on the computed surface under `bevel.borderRadius`.'
  );
  lines.push('');
  lines.push('Normalisations applied to both sides before comparison. Each could hide a difference:');
  lines.push('');
  lines.push('- Whitespace runs collapse to one space and are trimmed. Could hide a real text-layout difference.');
  lines.push(
    '- `transparent` equals `rgba(0, 0, 0, 0)` in colour-valued keys. Could hide a colour that is written two ways.'
  );
  lines.push(
    '- `box-shadow` and `background-image` compare as unordered sets of top-level layers (parenthesis-aware split, sorted). Could hide a paint-order difference between overlapping layers.'
  );
  lines.push(
    '- `none` equals the empty string for `box-shadow`, `background-image`, `content` and `text-decoration-line`. Could hide a value one side spells `none` and the other leaves unset.'
  );
  lines.push(
    '- An outline with `outline-style: none` paints nothing, so its width, colour and offset normalise to `none` too. `outline-color` computes to `currentColor`, which would otherwise make every case differ whenever the text colour differs. Could hide an outline one side disables while the other paints it -- it cannot: `outline-style` is one of the four keys, so both sides collapse only when neither paints a ring.'
  );
  lines.push(
    '- A bevel whose four `bevel.border*Width` values are all `0px` paints nothing, so its four styles normalise to `none` and its four colours to `rgba(0, 0, 0, 0)` too. What this exists for: the fork ships Tailwind\'s preflight (`border: 0 solid` on every element and pseudo-element) while the reference\'s reset lists elements only, so a subject with no bevel of its own is `solid` on the fork\'s `::before` and `none` on the reference\'s -- two resets, not two components. Could hide a border one side disables while the other paints it -- it cannot: every width is still compared, and the rule only runs when all four are `0px`, so a painted border still fails on its width, style and colour.'
  );
  lines.push(
    '- `font-family` is lowercased and unquoted; geometry is relative to the case cell and rounded to 0.01px; numeric strings (px) compare as strings.'
  );
  lines.push(
    '- A recorded pixel maximum is rounded up to 0.1% (24 px of a 24,000 px cell). The guard band covers what the harness proof measured: reference captures differ by at most 16 px per cell of 24,000 (0.067%) between fresh browser sessions — the worst Linux CI observation was 6 px, on glyph edges, where the reference\'s React 18/styled-components stack rasterises slightly differently between launches — while the fork differs by 4 px in its `frame-window` and `frame-field` cells — the outermost glyph-antialias column of `Aa 123` — between Chromium launches (8 cells, observed in roughly one launch pair in three, stable within a session). Both bounds sit below the guard band, so a painted difference large enough to matter is far above it.'
  );
  lines.push('');
  lines.push(
    `- A case with a recorded pixel maximum is allowed that maximum plus a ${pct(PIXEL_PLATFORM_TOLERANCE)} cross-platform budget (240 px of a 24,000 px cell). The maxima are recorded on macOS and CI runs the same pinned Chromium build on Linux: the first Linux run exceeded 19 of the 32 recorded maxima in one direction, worst +0.35 pp (\`button-raised-active\` 4.65% against 4.30%, \`frame-inside-shadow\` 11.21% against 11.00%, \`button-fullwidth\` 23.16% against 23.10%). The budget is absolute rather than proportional because the overshoots do not scale with the case's ratio: the worst was on a 4.30% case and the 23.10% case overshot 0.06 pp, so a proportional band would allow the most where the drift is smallest. It applies only to a case with a recorded maximum, and a difference above the budget still fails.`
  );
  lines.push('');
  lines.push(
    `- A case with no recorded pixel maximum -- no exception entry, or an entry that records other surfaces with \`maxDiffRatio: 0\` -- is allowed at most the ${pct(PIXEL_FLOOR_RATIO)} floor, 24 px of a 24,000 px cell. That is the gate's own guard band, not a component tolerance: PR #28's \`check:visual\` failed once with \`UNEXPECTED frame-field: pixels 0.04% > 0.00%\` and passed on a rerun of the same commit, the text-antialias wobble \`frame-field\` (\`Aa 123\`) shows between launches and that the determinism checks bound at 16 px on the reference and 24 px on the fork. A difference above the floor still fails. A case with no recorded maximum whose pixels differ within the floor is listed under "Within the pixel floor" with its differing pixels and ratio, so a creeping change stays visible even while it passes.`
  );
  lines.push('');
  lines.push(
    'Accessibility exceptions store a boolean, not line-level paths into the snapshot: a path into indented snapshot text would break on any reordering and would say nothing a reader cannot see by comparing the two strings in the report.'
  );
  lines.push('');
  lines.push(
    'Surfaces are reported separately on purpose: a computed-style pass with a pixel failure means something is painted that the probe does not name.'
  );
  lines.push('');
  return lines.join('\n');
}

export async function writeReport(report, outRoot) {
  await mkdir(outRoot, { recursive: true });
  const jsonFile = path.join(outRoot, 'report.json');
  const markdownFile = path.join(outRoot, 'report.md');
  await writeFile(jsonFile, `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(markdownFile, markdown(report));
  return { jsonFile, markdownFile };
}

export function printSummary(report) {
  const { summary } = report;
  console.log(
    `VISUAL: ${summary.cases} cases, ${summary.stages} stages, ${summary.themes} themes (${summary.pixelThemes} with pixels), Chromium ${report.parameters.browserVersion ?? 'unknown'}`
  );
  console.log(`computed keys differing: ${summary.computedKeys} across ${summary.computedCases} cases`);
  console.log(`dom paths differing: ${summary.domPaths} across ${summary.domCases} cases`);
  console.log(`a11y snapshots differing: ${summary.a11yCases} cases`);
  console.log(`pixel-diff cases: ${summary.pixelCases} of ${summary.cases}`);
  console.log(
    `unexpected: ${summary.unexpected.total} cases (computed ${summary.unexpected.bySurface.computed}, dom ${summary.unexpected.bySurface.dom}, a11y ${summary.unexpected.bySurface.a11y}, pixels ${summary.unexpected.bySurface.pixels})`
  );
  console.log(
    `resolved: ${summary.resolved.total} cases (${summary.resolved.computed} computed keys, ${summary.resolved.dom} dom paths, ${summary.resolved.a11y} a11y)`
  );
  console.log(
    `known differences: ${summary.recorded.cases} cases recorded${summary.recorded.owners.length > 0 ? ` (${summary.recorded.owners.map((entry) => `${entry.owner}: ${entry.cases}`).join(', ')})` : ''}`
  );
  console.log(
    `pixel platform budget: ${pct(PIXEL_PLATFORM_TOLERANCE)} on cases with a recorded maximum`
  );
  for (const id of Object.keys(report.withinFloor ?? {}).sort()) {
    const pixels = report.withinFloor[id].pixels;
    console.log(
      `WITHIN FLOOR ${id}: ${pixels.differingPixels}/${pixels.totalPixels} px (${pct(pixels.ratio)}, floor ${pct(pixels.allowedRatio)})`
    );
  }
  console.log(`within floor: ${summary.withinFloor?.cases ?? 0} cases`);
  for (const id of Object.keys(report.unexpected).sort()) {
    const entry = report.unexpected[id];
    const parts = [];
    if (entry.computed.length > 0) parts.push(`computed ${entry.computed.map((item) => item.key).join(', ')}`);
    if (entry.dom.length > 0) parts.push(`dom ${entry.dom.map((item) => item.path).join(', ')}`);
    if (entry.a11y) parts.push('a11y');
    if (entry.pixels) parts.push(`pixels ${pct(entry.pixels.ratio)} > ${pixelBoundParts(entry.pixels)}`);
    console.log(`UNEXPECTED ${id}: ${parts.join('; ')}`);
  }
}
