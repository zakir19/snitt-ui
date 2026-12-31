/**
 * Writes the shadcn registry: one JSON file per component, hook and helper,
 * straight from the same source the npm package is built from.
 *
 *   node tools/build-registry.mjs [--out apps/docs/public/r]
 *
 * Every version is also kept under r/<version>/, so an upgrade can compare what
 * you copied with what it was copied from.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { readBlocks } from './lib/catalog.mjs';
import { cssToObject } from './lib/css-to-object.mjs';
import { tidy } from './lib/tidy.mjs';

const { values } = parseArgs({
  options: { out: { type: 'string', default: 'apps/docs/public/r' }, base: { type: 'string' } },
});
const root = fileURLToPath(new URL('..', import.meta.url));
const src = join(root, 'packages/react/src');
const out = resolve(root, values.out);
const manifest = JSON.parse(readFileSync(join(root, 'packages/react/package.json'), 'utf8'));
const HOMEPAGE = values.base ?? manifest.homepage;
const NAMESPACE = '@snitt-ui';

const read = (path) => readFileSync(path, 'utf8');
const versionOf = { ...manifest.devDependencies, ...manifest.dependencies };
const catalog = Object.fromEntries(
  [...read(join(root, 'pnpm-workspace.yaml')).matchAll(/^ {2}'?([^':\s]+)'?:\s*'?([^'\n]+)'?$/gm)].map((match) => [match[1], match[2]]),
);

/** `react` and the tools are already there in any project that uses the CLI. */
const ASSUMED = new Set(['react', 'react-dom', 'cn']);

function npmName(specifier) {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

/**
 * What a file is called once it lands in someone's project, and which item it
 * belongs to. A component keeps one file next to the others. Helper files go in
 * a folder with its name.
 */
function targetOf(path) {
  const [area, folder, ...rest] = relative(src, path).replaceAll('\\', '/').replace(/\.tsx?$/, '').split('/');
  const extension = /\.tsx?$/.exec(path)[0];
  // `name` is what the first line of the copied file says. It starts with the item, so the file can be found again.
  const at = (item, type, alias, part) => ({ item, type, alias, file: `${alias}${extension}`, name: part ? `${item}/${part}` : item });
  // The shadcn CLI drops folders it does not expect, and then every `data.ts` and `index.ts` lands on top of the last one.
  const inFolder = (...place) => ({ ...at(...place), isFixed: true });
  if (area === 'components') {
    const part = rest.join('/');
    return part === folder ? at(folder, 'registry:ui', `ui/${folder}`) : at(folder, 'registry:ui', `ui/${folder}/${part}`, part);
  }
  if (area === 'blocks') {
    const part = rest.join('/') === folder ? '' : rest.join('/');
    return inFolder(`block-${folder}`, 'registry:component', `components/blocks/${folder}${part && `/${part}`}`, part);
  }
  if (area === 'hooks') return at(folder, 'registry:hook', `hooks/${folder}`);
  if (area === 'theme') return inFolder('lib-theme', 'registry:lib', `lib/theme/${folder}`, folder === 'index' ? '' : folder);
  return at(`lib-${folder}`, 'registry:lib', `lib/${folder}`);
}

/** Rewrites imports to the aliases the CLI swaps for the project's own, and collects what the file needs. */
function convert(path) {
  const npm = new Set();
  const items = new Set();
  const own = targetOf(path).item;
  const content = read(path).replace(/((?:from|import)\s+|import\()'([^']+)'/g, (whole, keyword, specifier) => {
    if (specifier.startsWith('@snitt-ui/react/')) {
      // Blocks are written the way an app is, with imports from the package.
      const path = specifier.slice('@snitt-ui/react/'.length);
      const [area, name] = path.includes('/') ? path.split('/') : ['ui', path];
      // lib/utils is the project's own, so there is no item to ask for.
      if (path !== 'lib/utils') items.add(area === 'lib' ? `lib-${name}` : name);
      return `${keyword}'@/registry/snitt/${area}/${name}'`;
    }
    if (!specifier.startsWith('.')) {
      const name = npmName(specifier);
      if (!ASSUMED.has(name)) npm.add(name);
      return whole;
    }
    const target = targetOf(resolve(dirname(path), specifier));
    // Every shadcn project has its own lib/utils with cn in it.
    if (target.alias !== 'lib/utils' && target.item !== own) items.add(target.item);
    // Written the way the shadcn CLI writes it, or the copy looks like somebody edited it.
    return `${keyword}'@/registry/snitt/${target.alias.replace(/\/index$/, '')}'`;
  });
  return { content: tidy(content), npm, items };
}

function dependency(name) {
  const range = versionOf[name];
  const version = range?.startsWith('catalog:') ? catalog[name] : range;
  return version ? `${name}@${version}` : name;
}

function readMeta(folder, name) {
  const text = read(join(folder, `${name}.meta.ts`));
  const string = (key) => new RegExp(`\\b${key}:\\s*(?:'((?:[^'\\\\]|\\\\.)*)'|"([^"]*)")`).exec(text);
  const value = (key) => {
    const match = string(key);
    return (match?.[1] ?? match?.[2] ?? '').replace(/\\'/g, "'");
  };
  return { title: value('title'), summary: value('summary'), category: value('category'), status: value('status') || 'stable' };
}

/** One registry item from one or more source files. The first one gives it its name. */
function makeItem(paths, extra = {}) {
  const { item: name, type } = targetOf(paths[0]);
  const converted = paths.map((path) => ({ ...targetOf(path), ...convert(path) }));
  const files = converted.map(({ content, name: file, type: kind, file: at, isFixed }) => {
    const hash = createHash('sha256').update(content).digest('hex').slice(0, 10);
    const stamp = `// snitt ${file} ${manifest.version} ${hash}. Keep this line: \`npx @snitt-ui/cli upgrade\` reads it.\n`;
    const directive = /^'use client';\n/.exec(content)?.[0] ?? '';
    return { path: `registry/snitt/${at}`, type: kind, ...(isFixed ? { target: at } : null), content: `${directive}${stamp}${content.slice(directive.length)}` };
  });
  const merged = (key) => [...new Set(converted.flatMap((file) => [...file[key]]))].sort();
  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name,
    type,
    ...extra,
    dependencies: merged('npm').map(dependency),
    registryDependencies: [...(type === 'registry:ui' ? ['core'] : []), ...merged('items')].map((item) => `${NAMESPACE}/${item}`),
    files,
    meta: { version: manifest.version, ...extra.meta },
  };
}

/** The component first, then its helpers. Tests and docs data stay behind. */
function filesIn(folder, main) {
  return readdirSync(folder)
    .filter((file) => /\.tsx?$/.test(file) && !/\.(?:test|meta)\.tsx?$/.test(file))
    .sort((a, b) => Number(b.startsWith(`${main}.ts`)) - Number(a.startsWith(`${main}.ts`)) || a.localeCompare(b))
    .map((file) => join(folder, file));
}

function components() {
  const folder = join(src, 'components');
  return readdirSync(folder)
    .filter((name) => existsSync(join(folder, name, `${name}.tsx`)) && existsSync(join(folder, name, `${name}.meta.ts`)))
    .map((name) => {
      const { title, summary, category, status } = readMeta(join(folder, name), name);
      return makeItem(filesIn(join(folder, name), name), {
        title,
        description: summary,
        categories: [category],
        meta: { status },
      });
    });
}

const plain = (folder) =>
  readdirSync(join(src, folder))
    .filter((file) => /\.ts$/.test(file) && !/\.test\.ts$/.test(file) && file !== 'utils.ts')
    .map((file) => {
      const path = join(src, folder, file);
      const comment = /\/\*\*\s*([\s\S]*?)\*\//.exec(read(path))?.[1] ?? '';
      const description = comment.replace(/^\s*\* ?/gm, '').split(/\n\s*\n/)[0]?.replace(/\s+/g, ' ').trim();
      return makeItem([path], { title: file.replace('.ts', ''), description });
    });

/** The styles come from a package, the colours go into the project. */
function styleItems() {
  const tokens = cssToObject(read(join(src, 'styles/tokens.css')));
  const base = cssToObject(read(join(src, 'styles/base.css')));
  const unprefix = (values) => Object.fromEntries(Object.entries(values).map(([key, value]) => [key.replace(/^--/, ''), value]));
  const light = { ...unprefix(tokens[':root, .light']) };
  const dark = { ...unprefix(tokens['.dark']) };
  delete light['color-scheme'];
  delete dark['color-scheme'];
  return [
    {
      $schema: 'https://ui.shadcn.com/schema/registry-item.json',
      name: 'core',
      type: 'registry:item',
      title: 'Core styles',
      description: 'The shared utilities, springs and keyframes every Snitt component uses. Works on top of your own theme.',
      dependencies: [`@snitt-ui/tailwind@^${manifest.version}`],
      css: { '@import "@snitt-ui/tailwind"': {} },
      meta: { version: manifest.version },
    },
    {
      $schema: 'https://ui.shadcn.com/schema/registry-item.json',
      name: 'theme',
      type: 'registry:theme',
      title: 'Snitt theme',
      description: 'The default Snitt colours, corners and shadows, for light and dark.',
      cssVars: { theme: unprefix(base['@theme inline']), light, dark },
      meta: { version: manifest.version },
    },
  ];
}

const blocks = (await readBlocks()).map(({ name, title, summary, category }) =>
  makeItem(filesIn(join(src, 'blocks', name), name), { type: 'registry:block', title, description: summary, categories: [category] }),
);
const themeEngine = makeItem(filesIn(join(src, 'theme'), 'index'), {
  title: 'Theme engine',
  description: 'Builds a light and a dark theme from one brand colour, with contrast that holds.',
});
const items = [...styleItems(), ...components(), ...plain('hooks'), ...plain('lib'), themeEngine, ...blocks];
const known = new Set(items.map(({ name }) => name));
for (const { name, registryDependencies = [] } of items) {
  for (const needed of registryDependencies) {
    if (!known.has(needed.replace(`${NAMESPACE}/`, ''))) throw new Error(`${name} needs ${needed}, which is not in the registry.`);
  }
}

for (const folder of [out, join(out, manifest.version)]) {
  mkdirSync(folder, { recursive: true });
  for (const item of items) writeFileSync(join(folder, `${item.name}.json`), `${JSON.stringify(item, null, 2)}\n`);
  writeFileSync(
    join(folder, 'registry.json'),
    `${JSON.stringify(
      {
        $schema: 'https://ui.shadcn.com/schema/registry.json',
        name: 'snitt',
        homepage: HOMEPAGE,
        // The catalogue lists files without their content; each item has its own.
        items: items.map(({ $schema: _schema, files, cssVars: _vars, ...item }) => ({
          ...item,
          ...(files ? { files: files.map(({ content: _content, ...file }) => file) } : null),
        })),
      },
      null,
      2,
    )}\n`,
  );
}
console.log(`Registry: ${items.length} items, version ${manifest.version}, in ${relative(root, out)}`);
