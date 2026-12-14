// Reference build. The root is the REPOSITORY ROOT, not this directory: the fork's
// @tailwindcss/vite plugin scans from the Vite root, and both builds must resolve
// `react` and `react-dom` from the same tree their entry was written for. Keeping the
// two configs structurally identical also keeps the two documents on one origin.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const entry = fileURLToPath(new URL('./main.jsx', import.meta.url));

export default defineConfig({
  root: repoRoot,
  base: './',
  publicDir: false,
  // JSX goes through Vite's Oxc with the automatic runtime. The repository's
  // tsconfig covers src/ only, so .jsx entries in this fixture are not picked up by
  // tsconfig's `jsx: react-jsx`; it is set here instead.
  oxc: {
    jsx: {
      runtime: 'automatic',
    },
  },
  // No plugins: the reference has no CSS to process, and JSX is handled by Vite's
  // Oxc with the automatic runtime.
  build: {
    cssCodeSplit: false,
    emptyOutDir: true,
    outDir: 'test/visual/.out/reference',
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
