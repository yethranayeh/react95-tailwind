import { defineConfig } from 'vite';
import { moduleMeta } from './lib-plugin.js';

export default defineConfig({
  plugins: [moduleMeta('popover-portal')],
  build: {
    outDir: 'dist-popover-portal',
    emptyOutDir: true,
    minify: 'oxc',
    target: 'es2020',
    lib: { entry: 'src/lib-popover-portal.js', formats: ['es'], fileName: () => 'popover-portal.min.js' },
    rollupOptions: {
      external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'],
    },
  },
});
