import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// base relativa: o build abre de qualquer subpasta/subdomínio e também via `vite preview` offline.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        presenter: resolve(import.meta.dirname, 'presenter.html'),
      },
    },
  },
  server: { port: 5173, open: false },
});
