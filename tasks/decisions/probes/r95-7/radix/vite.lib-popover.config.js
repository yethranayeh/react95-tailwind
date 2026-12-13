import { defineConfig } from 'vite';
import { moduleMeta } from './lib-plugin.js';

export default defineConfig({
  plugins: [moduleMeta('popover')],
  build: {
    outDir: 'dist-popover',
    emptyOutDir: true,
    minify: 'oxc',
    target: 'es2020',
    lib: { entry: 'src/lib-popover.js', formats: ['es'], fileName: () => 'popover.min.js' },
    rollupOptions: {
      external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'],
    },
  },
});
