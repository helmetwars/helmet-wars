import { defineConfig } from 'vite';

// Bundles the server and the shared simulation into one file; `ws` stays an installed package.
export default defineConfig({
  build: { ssr: 'src/main.ts', outDir: 'dist', target: 'node22', emptyOutDir: true },
  ssr: { noExternal: ['@helmet-wars/shared'] },
});
