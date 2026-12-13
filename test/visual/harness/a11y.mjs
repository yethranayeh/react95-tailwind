// The accessibility surface: Playwright's aria snapshot (the YAML-serialised
// accessible tree) of each case cell, one per side.
//
// Comparison is a boolean: the snapshot strings differ or they do not, and both are
// kept in the report so a difference can be read. Exceptions therefore store a
// boolean for this surface and not line-level paths -- a path into a snapshot's
// indented text would break on any reordering the snapshot makes and would say
// nothing a reader cannot see by line-diffing the two strings. That brittleness is
// written down in the report legend as well.
export async function readA11y(frame, caseIds) {
  const snapshots = {};
  for (const id of caseIds) {
    snapshots[id] = await frame.locator(`[data-case="${id}"]`).ariaSnapshot();
  }
  return snapshots;
}

// Both snapshots side by side, first differing line only: enough to read in the
// report, without turning the report into a second copy of the snapshot.
export function firstDifference(reference, fork) {
  const referenceLines = String(reference ?? '').split('\n');
  const forkLines = String(fork ?? '').split('\n');
  const shared = Math.min(referenceLines.length, forkLines.length);
  for (let index = 0; index < shared; index += 1) {
    if (referenceLines[index] !== forkLines[index]) {
      return [referenceLines[index].trim(), forkLines[index].trim()];
    }
  }
  if (referenceLines.length !== forkLines.length) {
    return [
      referenceLines[shared]?.trim() ?? '(end of snapshot)',
      forkLines[shared]?.trim() ?? '(end of snapshot)',
    ];
  }
  return null;
}
