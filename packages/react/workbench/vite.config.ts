import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { prebundle } from '../prebundle.ts';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  cacheDir: fileURLToPath(new URL('../node_modules/.vite/workbench', import.meta.url)),
  plugins: [react(), tailwindcss()],
  resolve: { conditions: ['snitt-source', 'module', 'browser', 'development|production'] },
  server: { host: '127.0.0.1', port: 4872, strictPort: true, hmr: false },
  optimizeDeps: { include: prebundle, entries: ['./main.tsx'] },
});
