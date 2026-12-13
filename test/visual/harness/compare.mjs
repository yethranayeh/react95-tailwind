// Comparison and the exception file.
//
// Four surfaces are compared separately (computed styles, DOM, accessibility, pixels)
// so a difference in one does not read as a failure of another. The exception file is
// the only place a known difference may live, and it is keyed by case and property:
// a new property fails even when the case already has an exception.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { UNCOMPARED_KEYS } from './probe.mjs';

// ---------------------------------------------------------------------------
// Computed styles

// Both sides are already normalised (probe.mjs). A key present on one side only is a
// difference too, so the key set is the union. The layer markers are skipped: they say
// which layer a value came from, and that is expected to differ (see UNCOMPARED_KEYS).
export function compareProbes(reference, fork) {
  const compared = {};
  for (const id of Object.keys(reference).sort()) {
    const referenceRecord = reference[id];
    const forkRecord = fork[id];
    if (!referenceRecord) throw new Error(`probe record for ${id} is missing on the reference side`);
    if (!forkRecord) throw new Error(`probe record for ${id} is missing on the fork side`);

    const keys = [...new Set([...Object.keys(referenceRecord), ...Object.keys(forkRecord)])]
      .filter((key) => !UNCOMPARED_KEYS.has(key))
      .sort();
    const differing = [];
    for (const key of keys) {
      const referenceValue = referenceRecord[key] ?? null;
      const forkValue = forkRecord[key] ?? null;
      if (referenceValue !== forkValue) {
        differing.push({ key, reference: referenceValue, fork: forkValue });
      }
    }
    compared[id] = { differing };
  }
  return compared;
}

// ---------------------------------------------------------------------------
// Pixels

// Two PNG buffers of the same size. Dimensions must match: a cell that paints at a
// different size is not a pixel-diff question, it is a broken fixture, so this throws
// instead of scaling or cropping.
//
// The defaults are the gate's setting: a per-pixel delta of 10% or less counts as the
// same pixel, and pixelmatch skips pixels it classifies as antialiased. That is right
// for the verdict -- a painted difference large enough to matter is far above it -- but
// it is blind to a glyph-edge wobble of a few 20/255 steps, so self-test.mjs asks for
// the stricter count (threshold 0, antialiasing included) when it bounds the fork.
export function comparePixels(referencePng, forkPng, { threshold = 0.1, includeAA = false } = {}) {
  const reference = PNG.sync.read(referencePng);
  const fork = PNG.sync.read(forkPng);
  if (reference.width !== fork.width || reference.height !== fork.height) {
    throw new Error(
      `image sizes differ: reference ${reference.width}x${reference.height}, fork ${fork.width}x${fork.height}`
    );
  }
  const differingPixels = pixelmatch(reference.data, fork.data, null, reference.width, reference.height, {
    threshold,
    includeAA,
  });
  const totalPixels = reference.width * reference.height;
  return { differingPixels, totalPixels, ratio: totalPixels === 0 ? 0 : differingPixels / totalPixels };
}

// How far a live reference capture may sit from the committed reference image, in
// differing-pixel ratio: 5%, 24,000 pixels of an 800x600 stage image. One tolerance,
// shared by everything that compares a capture against a committed image, so the proof
// step can never be stricter or looser than the gate it proves.
//
// It is the oracle's tolerance, not a component tolerance. The reference images are
// recorded wherever `--record` runs (macOS today), while the gate runs in the pinned
// Linux container; the same rasterisation difference that makes exact pixel bounds
// environment-bound (see PIXEL_PLATFORM_TOLERANCE) also makes these images differ by a
// fraction of a percent between the two. Holding the images to byte-equality outside
// the recording environment would fail them for a rendering difference no component
// caused, and a proof step stricter than its gate deadlocks CI: the gate passes, the
// self-test it claims to prove cannot.
//
// In-run exactness is asserted separately: the self-test's A3 (reference cell PNGs) and
// A5 (reference stage PNGs) compare two fresh sessions in one environment byte for
// byte. That is where "repeated reference runs agree" is actually proven; this constant
// is only the bound on comparing across environments.
export const REFERENCE_DRIFT_TOLERANCE = 0.05;

// ---------------------------------------------------------------------------
// The exception file

// The comment is written into the file and is the instruction a reader of the file
// needs: why the entries exist and how to regenerate them.
export const EXCEPTIONS_COMMENT =
  'Known differences between the fork and the react95@4.0.0 reference. A property listed here is expected to differ; remove it when the port reaches parity. Regenerate with: node test/visual/harness/run.mjs --record';

export async function loadExceptions(file) {
  const text = await readFile(file, 'utf8');
  const parsed = JSON.parse(text);
  return {
    $comment: parsed.$comment ?? null,
    cases: parsed.cases ?? {},
  };
}

// Deterministic on disk: sorted case ids, sorted property and path arrays, a fixed
// field order per case, two-space indent and one trailing newline. A re-record of the
// same run produces a byte-identical file, so a diff in review means a real change.
export async function writeExceptions(file, exceptions) {
  const cases = {};
  for (const id of Object.keys(exceptions.cases).sort()) {
    const entry = exceptions.cases[id];
    cases[id] = {
      owner: entry.owner,
      justification: entry.justification,
      computed: [...(entry.computed ?? [])].sort(),
      dom: [...(entry.dom ?? [])].sort(),
      a11y: entry.a11y === true,
      maxDiffRatio: entry.maxDiffRatio ?? 0,
    };
  }
  const body = { $comment: exceptions.$comment ?? EXCEPTIONS_COMMENT, cases };
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(body, null, 2)}\n`);
}

// ---------------------------------------------------------------------------
// Applying the exceptions

// Cross-platform rasterisation budget, in ratio points: 1.00% is 240 pixels of a
// 24,000 px cell. Recorded maxima are measured on macOS; CI runs the same pinned
// Chromium build inside the Linux container, and the first Linux run exceeded 19 of the
// 32 recorded maxima in one direction, worst +0.35 pp (`button-raised-active` 4.65%
// against 4.30%). This absolute budget is about three times that overshoot.
//
// Absolute, not proportional: the measured overshoots do not scale with the case's
// ratio. The worst was +0.35 pp on a 4.30% case (`button-raised-active`), +0.21 pp on
// an 11.00% one (`frame-inside-shadow`), and +0.06 pp on the 23.10% case with the most
// room (`button-fullwidth`). A proportional budget would have allowed the least where
// the drift was largest and the most where it was smallest, which is the wrong shape.
export const PIXEL_PLATFORM_TOLERANCE = 0.01;

// `observations` is `{ [caseId]: observation }`, where an observation carries only the
// differences found for that case:
//   computed: { [key]: { reference, fork, themes } }
//   dom:      { [path]: { reference, fork, themes } }
//   a11y:     { different, reference, fork, theme, themes }
//   pixels:   { ratio, differingPixels, totalPixels, byTheme } | null
//
// Returns `{ unexpected, resolved }`. Unexpected names the observed item, not just the
// case, so a report row can be acted on. Resolved names each recorded item that no
// longer differs; resolved items never fail the run.
export function applyExceptions(observations, exceptions) {
  const recorded = exceptions.cases ?? {};
  const unexpected = {};
  const resolved = {};

  for (const id of Object.keys(observations).sort()) {
    const observation = observations[id];
    const exception = recorded[id] ?? null;

    // A case with no exception tolerates nothing: every observed difference is
    // unexpected. An empty allowed set is exactly that, without a second code path.
    const allowedComputed = new Set(exception?.computed ?? []);
    const allowedDom = new Set(exception?.dom ?? []);
    const allowedA11y = exception?.a11y === true;
    // The pixel bound has two parts. A case with a recorded maximum may exceed it by the
    // platform budget, because the maximum was measured where the baselines were recorded
    // and CI rasterises the same browser on another OS. A recorded maximum of 0 gets no
    // budget: that case's pixels were never accepted as differing (`--record` writes an
    // entry for a computed or DOM difference with no pixel difference), so the gate must
    // still hold it to pixel-identical, exactly as a case with no entry at all.
    const recordedRatio = exception?.maxDiffRatio ?? 0;
    const allowedRatio = recordedRatio > 0 ? recordedRatio + PIXEL_PLATFORM_TOLERANCE : 0;

    const observedComputed = Object.keys(observation.computed).sort();
    const observedDom = Object.keys(observation.dom).sort();
    const ratio = observation.pixels?.ratio ?? 0;

    // A new computed key fails even when the case already has an exception.
    const computedUnexpected = observedComputed.filter((key) => !allowedComputed.has(key));
    const domUnexpected = observedDom.filter((entry) => !allowedDom.has(entry));
    const a11yUnexpected = observation.a11y.different && !allowedA11y;
    // Exactly "above": a ratio equal to the effective bound passes, and so does a lower
    // one. The bound is the recorded maximum plus the platform budget, or 0 when the case
    // has no record to offset.
    const pixelsUnexpected = ratio > allowedRatio;

    if (computedUnexpected.length > 0 || domUnexpected.length > 0 || a11yUnexpected || pixelsUnexpected) {
      unexpected[id] = {
        stage: observation.stage,
        computed: computedUnexpected.map((key) => ({ key, ...observation.computed[key] })),
        dom: domUnexpected.map((entry) => ({ path: entry, ...observation.dom[entry] })),
        a11y: a11yUnexpected ? observation.a11y : null,
        pixels: pixelsUnexpected
          ? { ...observation.pixels, maxDiffRatio: recordedRatio, allowedRatio }
          : null,
      };
    }

    // Resolved: recorded items that no longer differ.
    const resolvedComputed = [...allowedComputed].filter((key) => !observedComputed.includes(key)).sort();
    const resolvedDom = [...allowedDom].filter((entry) => !observedDom.includes(entry)).sort();
    const resolvedA11y = allowedA11y && !observation.a11y.different;
    if (resolvedComputed.length > 0 || resolvedDom.length > 0 || resolvedA11y) {
      resolved[id] = {
        owner: exception.owner,
        computed: resolvedComputed,
        dom: resolvedDom,
        a11y: resolvedA11y,
      };
    }
  }

  // A recorded case that is no longer observed at all cannot differ any more. It is
  // resolved, not silently dropped, so the stale entry points at the file to edit.
  for (const id of Object.keys(recorded).sort()) {
    if (observations[id]) continue;
    const exception = recorded[id];
    resolved[id] = {
      owner: exception.owner,
      computed: [...(exception.computed ?? [])].sort(),
      dom: [...(exception.dom ?? [])].sort(),
      a11y: exception.a11y === true,
      missingCase: true,
    };
  }

  return { unexpected, resolved };
}
