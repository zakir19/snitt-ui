import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { prebundle } from './prebundle.ts';
import { commands } from './test/commands.ts';

// Each page takes about half a gigabyte, and this often runs on somebody's laptop.
// The same for both projects: vitest refuses to run them side by side otherwise.
const maxWorkers = process.env.CI ? 4 : 2;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { conditions: ['snitt-source', 'module', 'browser', 'development|production'] },
  optimizeDeps: { include: [...prebundle, 'axe-core', 'react-dom/server', 'vitest-browser-react'] },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['src/**/*.test.tsx'],
          setupFiles: ['./test/setup.ts'],
          testTimeout: 12_000,
          maxWorkers,
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright({ launchOptions: { args: ['--disable-gpu'] } }),
            instances: [{ browser: 'chromium', viewport: { width: 1024, height: 768 } }],
            commands,
          },
        },
      },
      {
        extends: true,
        // Node would look for the built package. These tests are about the source, whether anything was built or not.
        ssr: { resolve: { conditions: ['snitt-source', 'module', 'node', 'development|production'] } },
        test: {
          name: 'node',
          include: ['src/**/*.test.ts', 'test/ssr.test.tsx'],
          environment: 'node',
          maxWorkers,
          server: { deps: { inline: [/@snitt-ui\/react/] } },
        },
      },
    ],
  },
});
