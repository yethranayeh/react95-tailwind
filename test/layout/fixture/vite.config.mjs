// Flex / VisuallyHidden layout check build. The root is the REPOSITORY ROOT:
// @tailwindcss/vite scans from the Vite root, so a root inside
// test/layout/fixture would emit almost no utilities and the fixture would
// render without the layout classes under test.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const entry = fileURLToPath(new URL('./main.jsx', import.meta.url));

export default defineConfig({
  root: repoRoot,
  base: './',
  publicDir: false,
  plugins: [tailwindcss()],
  oxc: {
    jsx: { runtime: 'automatic' },
  },
  build: {
    cssCodeSplit: false,
    emptyOutDir: true,
    outDir: 'test/layout/.out',
    rolldownOptions: {
      input: entry,
      output: {
        entryFileNames: 'main.js',
        chunkFileNames: 'chunk-[name].js',
        assetFileNames: 'asset-[name][extname]',
      },
    },
  },
});
