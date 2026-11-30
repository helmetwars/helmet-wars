import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serves the game from a sub-folder; Vercel and local builds use the root.
  base: process.env.GITHUB_PAGES ? '/helmet-wars/' : '/',
  plugins: [
    react(),
    {
      // The list of models and pictures, for the loading screen to fetch ahead of time.
      name: 'helmet-wars-game-files',
      resolveId: (id) => (id === 'virtual:game-files' ? '\0game-files' : null),
      load(id) {
        if (id !== '\0game-files') return null;
        const root = fileURLToPath(new URL('./public', import.meta.url));
        const walk = (folder: string): { path: string; bytes: number }[] =>
          readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
            const path = `${folder}/${entry.name}`;
            if (entry.isDirectory()) return walk(path);
            return /\.(glb|png|jpg)$/.test(entry.name) ? [{ path, bytes: statSync(join(root, path)).size }] : [];
          });
        return `export default ${JSON.stringify([...walk('assets'), ...walk('ui')])};`;
      },
    },
    {
      // Online rooms run inside the development server, so Create room works with `npm run dev` alone.
      name: 'helmet-wars-rooms',
      apply: 'serve',
      async configureServer(server) {
        const web = server.httpServer;
        if (!web) return;
        const { attachRooms } = await server.ssrLoadModule(fileURLToPath(new URL('../server/src/attach.ts', import.meta.url)));
        const rooms = attachRooms(web);
        // Players whose network refuses WebSockets reach the rooms by ordinary requests.
        server.middlewares.use((request, response, next) => {
          if (!rooms.handle(request, response)) next();
        });
        // A restart of the development server brings a fresh set.
        const close = server.close.bind(server);
        server.close = async () => {
          rooms.stop();
          await close();
        };
      },
    },
    {
      // Hot-swapping a running 3D scene leaves half-updated graphics behind, so reload the whole page instead.
      name: 'helmet-wars-full-reload',
      handleHotUpdate({ file, server }) {
        if (file.endsWith('.css')) return;
        server.ws.send({ type: 'full-reload' });
        return [];
      },
    },
  ],
  server: { port: 5173 },
  // The shared code is TypeScript source, so Vite must process it for the server too.
  ssr: { noExternal: ['@helmet-wars/shared'] },
  build: {
    target: 'es2022',
    // Three.js alone is ~550 kB minified; split it so app updates don't re-download it.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } },
    },
  },
});
