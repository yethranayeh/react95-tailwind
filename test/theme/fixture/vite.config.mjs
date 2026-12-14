// Theme-scope check build. The root is the REPOSITORY ROOT: @tailwindcss/vite scans
// from the Vite root, so a root inside test/theme/fixture would emit almost no
// utilities and the fixture would render without the colours under test.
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
  // JSX goes through Vite's Oxc with the automatic runtime; the repository's
  // tsconfig covers src/ only, so this fixture sets it here.
  oxc: {
    jsx: { runtime: 'automatic' },
  },
  build: {
    cssCodeSplit: false,
    emptyOutDir: true,
    outDir: 'test/theme/.out',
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
