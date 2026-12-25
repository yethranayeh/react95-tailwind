// R95-37 probe build. The root is the REPOSITORY ROOT for the same reason as
// test/visual/fork/vite.config.mjs and the R95-17 probe: @tailwindcss/vite scans from the
// Vite root, so a root inside this directory would emit almost no utilities and the
// components would render (and measure) unstyled.
//
// The output goes to the OS temp directory, never into this directory.
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url));
const page = fileURLToPath(new URL('./index.html', import.meta.url));

export const outDir = path.join(tmpdir(), 'r95-37-probe-out');

export default defineConfig({
  root: repoRoot,
  base: './',
  publicDir: false,
  plugins: [tailwindcss()],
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
