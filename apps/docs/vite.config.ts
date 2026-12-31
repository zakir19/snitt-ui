import { reactRouter } from '@react-router/dev/vite';
import tailwindcss from '@tailwindcss/vite';
import { prebundle } from '../../packages/react/prebundle.ts';
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss(), reactRouter()],
  // The site runs on the source of the components, so a change shows at once.
  resolve: { conditions: ['snitt-source', ...defaultClientConditions], dedupe: ['react', 'react-dom'] },
  environments: { ssr: { resolve: { conditions: ['snitt-source', ...defaultServerConditions], noExternal: ['@snitt-ui/react'] } } },
  // Found up front. One that turns up later makes the page reload halfway.
  optimizeDeps: { include: [...prebundle.map((name) => `@snitt-ui/react > ${name}`), 'react-router', 'react-router/dom'] },
  server: { port: 4880, fs: { allow: ['../..'] } },
});
