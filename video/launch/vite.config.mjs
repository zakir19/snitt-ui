import { fileURLToPath, pathToFileURL } from 'node:url';

/*
 * The film borrows the packages of the website, so it needs no package.json and no
 * lines in the lockfile. A plain name is looked up as if the website had asked for it.
 */
const site = fileURLToPath(new URL('../../apps/docs/', import.meta.url));
const { default: tailwindcss } = await import(pathToFileURL(`${site}node_modules/@tailwindcss/vite/dist/index.mjs`).href);

const borrow = {
  name: 'borrow-packages',
  enforce: 'pre',
  resolveId(source, importer) {
    if (/^[./\0]|^[a-z]:/i.test(source) || !importer || !/video[\\/]launch/.test(importer)) return null;
    return this.resolve(source, `${site}app/root.tsx`, { skipSelf: true });
  },
};

export default {
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  plugins: [borrow, tailwindcss()],
  resolve: { conditions: ['snitt-source', 'module', 'browser', 'production'], dedupe: ['react', 'react-dom'] },
  build: { outDir: 'build/page', emptyOutDir: true, minify: false, target: 'esnext', chunkSizeWarningLimit: 1e6, rollupOptions: { input: { film: 'index.html', wall: 'wall.html', marks: 'marks.html' } } },
};
