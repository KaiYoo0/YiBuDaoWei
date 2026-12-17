import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@core': resolve(__dirname, 'src/core'),
      '@view': resolve(__dirname, 'src/view'),
      '@platform': resolve(__dirname, 'src/platform'),
      '@config': resolve(__dirname, 'src/config'),
    },
  },
  base: '/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'assets',
  },
  test: {
    include: ['test/**/*.test.ts'],
  },
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
