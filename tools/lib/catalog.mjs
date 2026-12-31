/**
 * Everything the repo knows about its components, read once from the component
 * folders. The docs site, the registry, llms.txt and the packaged docs are all
 * written from this.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readComponentApi } from './component-api.mjs';
import { tidy } from './tidy.mjs';

export const root = fileURLToPath(new URL('../..', import.meta.url));
export const src = join(root, 'packages/react/src');
export const manifest = JSON.parse(readFileSync(join(root, 'packages/react/package.json'), 'utf8'));

const folder = join(src, 'components');
const read = (path) => readFileSync(path, 'utf8');

/** Installed with the package itself. Everything else is an optional peer. */
const INCLUDED = new Set(['react', 'react-dom', ...Object.keys(manifest.dependencies)]);

export const packageOf = (specifier) => specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/');

/** Packages and components a component needs, following its imports all the way down. */
function reach(path, seen = new Set(), packages = new Set()) {
  if (seen.has(path)) return packages;
  seen.add(path);
  for (const [, specifier] of read(path).matchAll(/(?:from|import)\s+'([^']+)'/g)) {
    if (specifier.startsWith('.')) reach(resolve(dirname(path), specifier), seen, packages);
    else packages.add(packageOf(specifier));
  }
  return packages;
}

async function readComponent(name) {
  const at = (file) => join(folder, name, file);
  const { default: meta } = await import(pathToFileURL(at(`${name}.meta.ts`)).href);
  const source = read(at(`${name}.tsx`));
  const api = readComponentApi(source, `${name}.tsx`);
  const uses = [...source.matchAll(/from '\.\.\/([\w-]+)\/[\w-]+\.tsx'/g)].map((match) => match[1]);
  return {
    name,
    ...meta,
    status: meta.status ?? 'stable',
    aliases: meta.aliases ?? [],
    related: (meta.related ?? []).filter((other) => existsSync(at(`../${other}`))),
    parts: meta.parts.map((part) => ({ name: part, ...(api.parts[part] ?? { description: '', props: [], bases: [] }) })),
    helpers: api.exports.filter((item) => !/^[A-Z]/.test(item)),
    examples: meta.examples.map((example) => ({ ...example, code: tidy(read(at(`examples/${example.id}.tsx`))).trim() })),
    peers: [...reach(at(`${name}.tsx`))].filter((item) => !INCLUDED.has(item)).sort(),
    uses: [...new Set(uses)].sort(),
    isClient: source.startsWith("'use client'"),
  };
}

/** Sorted by title. Folders that are only half written are left out. */
export async function readCatalog() {
  const names = readdirSync(folder).filter(
    (name) => existsSync(join(folder, name, `${name}.tsx`)) && existsSync(join(folder, name, `${name}.meta.ts`)),
  );
  const components = await Promise.all(names.map(readComponent));
  return components.sort((a, b) => a.title.localeCompare(b.title, 'en'));
}

/** Whole screens made from the components. */
export async function readBlocks() {
  const blocks = join(src, 'blocks');
  const names = existsSync(blocks) ? readdirSync(blocks).filter((name) => existsSync(join(blocks, name, `${name}.meta.ts`))) : [];
  const { BLOCK_CATEGORIES } = await import(pathToFileURL(join(src, 'meta.ts')).href);
  const order = Object.keys(BLOCK_CATEGORIES);
  const found = await Promise.all(
    names.map(async (name) => {
      const { default: meta } = await import(pathToFileURL(join(blocks, name, `${name}.meta.ts`)).href);
      const files = readdirSync(join(blocks, name))
        .filter((file) => /\.tsx?$/.test(file) && !/\.(?:test|meta)\.tsx?$/.test(file))
        .sort((a, b) => Number(b === `${name}.tsx`) - Number(a === `${name}.tsx`) || a.localeCompare(b))
        .map((file) => ({ name: file, code: tidy(read(join(blocks, name, file))).trim() }));
      const uses = files.flatMap(({ code }) => [...code.matchAll(/from '@snitt-ui\/react\/([\w-]+)'/g)].map((match) => match[1]));
      return { name, ...meta, files, uses: [...new Set(uses)].sort() };
    }),
  );
  return found.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category) || a.title.localeCompare(b.title, 'en'));
}

export async function readBlockCategories() {
  const { BLOCK_CATEGORIES } = await import(pathToFileURL(join(src, 'meta.ts')).href);
  return BLOCK_CATEGORIES;
}

export async function readCategories() {
  const { CATEGORIES } = await import(pathToFileURL(join(src, 'meta.ts')).href);
  return CATEGORIES;
}
