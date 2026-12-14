// R95-22 probe build. The root is the REPOSITORY ROOT for the same reason as
// test/visual/fork/vite.config.mjs and the R95-17 probe: @tailwindcss/vite scans from the
// Vite root, so a root inside this directory would emit almost no utilities and the Tooltip
// would render (and measure) unstyled.
//
// The output goes to the OS temp directory, never into this directory: the committed probe
// holds source only, with no copied `dist`.
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url));
const page = fileURLToPath(new URL('./index.html', import.meta.url));

// `run.mjs` serves this directory; the page keeps its repository-relative path inside it.
export const outDir = path.join(tmpdir(), 'r95-22-probe-out');

export default defineConfig({
  root: repoRoot,
  base: './',
  publicDir: false,
  plugins: [tailwindcss()],
  // .jsx goes through Vite's esbuild with the automatic runtime: the repository's
  // tsconfig covers src/ only, so this entry is not picked up by its `jsx: react-jsx`.
  esbuild: {
    jsx: 'automatic'
  },
  build: {
    cssCodeSplit: false,
    emptyOutDir: true,
    outDir,
    rollupOptions: {
      input: page
    }
  }
});
