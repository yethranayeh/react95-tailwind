import { defineConfig } from 'vite';
import { moduleMeta } from './lib-plugin.js';

export default defineConfig({
  plugins: [moduleMeta('select')],
  build: {
    outDir: 'dist-select',
    emptyOutDir: true,
    minify: 'oxc',
    target: 'es2020',
    lib: { entry: 'src/lib-select.js', formats: ['es'], fileName: () => 'select.min.js' },
    rollupOptions: {
      external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'],
    },
  },
});
