// Builds both fixture sides. Each side is a separate Vite build with the repository
// root as Vite root, so that the fork's @tailwindcss/vite plugin sees the whole tree
// and both sides resolve their own React from their own module tree.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const harnessDir = path.dirname(fileURLToPath(import.meta.url));
export const visualRoot = path.resolve(harnessDir, '..');
export const repoRoot = path.resolve(visualRoot, '../..');
export const outRoot = path.join(visualRoot, '.out');
export const viteBin = path.join(repoRoot, 'node_modules', 'vite', 'bin', 'vite.js');

function assertFile(file, label) {
  if (!existsSync(file)) {
    throw new Error(`${label} missing after build: ${path.relative(repoRoot, file)}`);
  }
}

export function findStylesheets(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true })
    .map((entry) => String(entry))
    .filter((entry) => entry.endsWith('.css'))
    .sort();
}

// The fork's stylesheet is emitted as an asset, not linked from an HTML file: the
// build input is a JS entry, so the harness documents link it themselves.
export function findForkStylesheet(out = outRoot) {
  const stylesheets = findStylesheets(path.join(out, 'fork'));
  if (stylesheets.length !== 1) {
    throw new Error(
      `expected exactly one fork stylesheet, found ${stylesheets.length}: ${stylesheets.join(', ') || 'none'}`
    );
  }
  return `fork/${stylesheets[0]}`.split(path.sep).join('/');
}

function buildSide(side) {
  execFileSync(
    process.execPath,
    [viteBin, 'build', '--config', path.join(visualRoot, side, 'vite.config.mjs'), '--logLevel', 'warn'],
    { cwd: repoRoot, stdio: 'inherit' }
  );
}

export function buildAll() {
  buildSide('reference');
  buildSide('fork');

  const referenceEntry = path.join(outRoot, 'reference', 'main.js');
  const forkEntry = path.join(outRoot, 'fork', 'main.js');
  assertFile(referenceEntry, 'reference entry');
  assertFile(forkEntry, 'fork entry');

  return {
    outRoot,
    referenceEntry,
    forkEntry,
    forkCss: findForkStylesheet(),
  };
}
