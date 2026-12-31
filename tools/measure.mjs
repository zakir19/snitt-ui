/**
 * Measures what each component adds to an app: its own code and everything it
 * needs, minified and compressed. React is left out, and so is the helper that
 * joins class names, because every component shares it. Writes
 * apps/docs/app/sizes.json, which the website shows.
 *
 *   node packages/react/build.mjs && node tools/measure.mjs
 *   node tools/measure.mjs --pieces      only the pieces, which need no build
 *
 * A piece is measured with the small files of the kit it brings along.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { listPieces, src } from './lib/pieces.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'packages/react/dist/components');
const target = join(root, 'apps/docs/app/sizes.json');
const onlyPieces = process.argv.includes('--pieces');
if (!onlyPieces && !existsSync(dist)) {
  console.error('Build the package first: node packages/react/build.mjs');
  process.exit(1);
}
// Vite belongs to the package, not to the workspace.
const { build } = await import(pathToFileURL(createRequire(join(root, 'packages/react/package.json')).resolve('vite')));

async function measure(name, entry = join(dist, name, `${name}.js`)) {
  const [result] = [
    await build({
      root: join(root, 'packages/react'),
      configFile: false,
      logLevel: 'silent',
      define: { 'process.env.NODE_ENV': '"production"' },
      build: {
        write: false,
        minify: true,
        target: 'es2023',
        lib: { entry, formats: ['es'], fileName: name },
        rollupOptions: { external: [/^react(?:-dom)?(?:\/|$)/] },
      },
    }),
  ].flat();
  const code = result.output.filter((file) => file.type === 'chunk').map((file) => file.code).join('\n');
  return gzipSync(code).length;
}

const rounded = (bytes) => Math.round(bytes / 100) / 10;
/** Four at a time. */
async function measureAll(names, run) {
  const sizes = {};
  const waiting = [...names];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let name = waiting.shift(); name; name = waiting.shift()) sizes[name] = rounded(Math.max(0, await run(name)));
    }),
  );
  return Object.fromEntries(names.toSorted().map((name) => [name, sizes[name]]));
}
const say = (what, sizes) => {
  const list = Object.entries(sizes).toSorted((a, b) => b[1] - a[1]);
  console.log(`${list.length} ${what}. Largest: ${list.slice(0, 5).map(([name, size]) => `${name} ${size} kB`).join(', ')}. Middle: ${list[Math.floor(list.length / 2)][1]} kB.`);
};

const known = existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : {};
if (!onlyPieces) {
  const shared = await measure('shared', join(dist, '../lib/utils.js'));
  const names = readdirSync(dist).filter((name) => existsSync(join(dist, name, `${name}.js`)));
  known.shared = rounded(shared);
  known.components = await measureAll(names, async (name) => (await measure(name)) - shared);
  say(`components measured, on top of ${known.shared} kB they share`, known.components);
}
known.pieces = await measureAll(listPieces(), (id) => measure('piece', join(src, `${id}.tsx`)));
say('pieces measured', known.pieces);
writeFileSync(target, `${JSON.stringify(known, null, 2)}\n`);
