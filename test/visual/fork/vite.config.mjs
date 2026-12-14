// Fork build. The root is the REPOSITORY ROOT: @tailwindcss/vite scans from the Vite
// root, so a root inside test/visual/fork would emit almost no utilities and the fork
// would render unstyled.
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
  // JSX goes through Vite's Oxc with the automatic runtime. The repository's
  // tsconfig covers src/ only, so .jsx entries in this fixture are not picked up by
  // tsconfig's `jsx: react-jsx`; it is set here instead.
  oxc: {
    jsx: {
      runtime: 'automatic',
    },
  },
  build: {
    cssCodeSplit: false,
    emptyOutDir: true,
    outDir: 'test/visual/.out/fork',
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
