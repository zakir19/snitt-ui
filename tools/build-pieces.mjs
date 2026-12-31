/**
 * Writes what the gallery shows and what the shadcn CLI hands out:
 *
 *   apps/docs/data/pieces/            one JSON per piece, with highlighted code
 *   apps/docs/data/pieces.json        the list
 *   apps/docs/public/pieces/          the search index, and one Markdown file per category
 *   apps/docs/public/r/               one registry item per piece and per kit file
 *   apps/docs/app/demos/              one module per category that knows where its demos are
 *
 *   node tools/build-pieces.mjs
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { manifest, root } from './lib/catalog.mjs';
import { highlight } from './lib/highlight.mjs';
import { asExample, listPieces, readPiece, src } from './lib/pieces.mjs';
import { tidy } from './lib/tidy.mjs';

const site = join(root, 'apps/docs');
const { version } = JSON.parse(readFileSync(join(root, 'packages/pieces/package.json'), 'utf8'));
const { CATEGORIES } = await import(pathToFileURL(join(src, 'kit/meta.ts')).href);
const start = performance.now();

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
}

const problems = [];
const pieces = listPieces().flatMap((id) => {
  try {
    return existsSync(join(src, `${id}.demo.tsx`)) ? [readPiece(id)] : [];
  } catch (error) {
    problems.push(`${id}: ${error.message}`);
    return [];
  }
});

// A name is an address: /pieces/text/ink-drop, @snitt-ui/ink-drop.
const names = new Map();
const components = new Set(readdirSync(join(root, 'packages/react/src/components')));
for (const { id, name, title } of pieces) {
  if (names.has(name)) problems.push(`${id} and ${names.get(name)} have the same name.`);
  if (components.has(name)) problems.push(`${id} has the name of a component.`);
  names.set(name, id);
  if (names.has(`title ${title}`)) problems.push(`${id} and ${names.get(`title ${title}`)} have the same title.`);
  names.set(`title ${title}`, id);
}

const order = Object.keys(CATEGORIES);
pieces.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category) || a.title.localeCompare(b.title, 'en'));
const brief = ({ name, category, title, summary, play, mood, tags, height, bleed, draws }) => ({ name, category, title, summary, play, mood, tags, height, bleed, draws });

write(join(site, 'data/pieces.json'), {
  version,
  categories: order.map((key) => ({ key, title: CATEGORIES[key], count: pieces.filter(({ category }) => category === key).length })).filter(({ count }) => count),
  pieces: pieces.map(brief),
});
write(join(site, 'public/pieces/index.json'), pieces.map(brief));

for (const piece of pieces) {
  const { code, demo: _demo, kit, ...rest } = piece;
  const example = asExample(piece);
  const block = async (text, language) => ({ code: text, lines: await highlight(text, language) });
  write(join(site, 'data/pieces', `${piece.id}.json`), {
    ...rest,
    kit,
    source: await block(code),
    example: { copied: await block(example.replaceAll(`@snitt-ui/pieces/${piece.id}`, `@/components/pieces/${piece.name}`)), package: await block(example) },
    install: {
      copied: [await block(`npx shadcn@latest add @snitt-ui/${piece.name}`, 'sh'), await block(`import { ${piece.component} } from '@/components/pieces/${piece.name}';`)],
      package: [await block('npm install @snitt-ui/pieces', 'sh'), await block(`import { ${piece.component} } from '@snitt-ui/pieces/${piece.id}';`)],
    },
  });
}

// One list of a thousand pieces would travel with every page that shows a single one.
for (const key of order) {
  const text = `// Written by tools/build-pieces.mjs.\nexport default import.meta.glob<{ default: React.ComponentType<Record<string, unknown>> }>('../../../../packages/pieces/src/${key}/*.demo.tsx');\n`;
  const path = join(site, 'app/demos', `${key}.ts`);
  if (!existsSync(path) || readFileSync(path, 'utf8') !== text) write(path, text);
}

// --- for agents --------------------------------------------------------------

for (const key of order) {
  const inside = pieces.filter(({ category }) => category === key);
  if (!inside.length) continue;
  const props = ({ parts, component }) =>
    parts
      .find(({ name }) => name === component)
      ?.props.filter(({ name }) => name !== 'className')
      .map((prop) => `  - \`${prop.name}${prop.required ? '' : '?'}: ${prop.type}\`${prop.default ? `, default ${prop.default}` : ''}. ${prop.description}`)
      .join('\n') ?? '';
  write(
    join(site, 'public/pieces', `${key}.md`),
    `# Snitt pieces: ${CATEGORIES[key].toLowerCase()}\n\nEach is one file without dependencies. Import from \`@snitt-ui/pieces/${key}/<name>\` or copy with \`npx shadcn@latest add @snitt-ui/<name>\`.\n\n${inside
      .map((piece) => `## ${piece.title}\n\n\`import { ${piece.component} } from '@snitt-ui/pieces/${piece.id}'\`\n\n${piece.summary} Starts on ${piece.play}. ${piece.mood === 'quiet' ? 'Quiet' : 'Loud'}.\n\n${props(piece)}`.trimEnd())
      .join('\n\n')}\n`,
  );
}

// --- for the shadcn CLI --------------------------------------------------------

const place = (path) => `components/pieces/${path}`;
const convert = (path) =>
  tidy(readFileSync(join(src, path), 'utf8'))
    .replace(/from '(?:\.\.\/kit|\.)\/([\w-]+)\.tsx?'/g, "from '@/components/pieces/kit/$1'");
const item = (name, path, target, extra) => ({
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name,
  type: 'registry:component',
  ...extra,
  files: [{ path: `registry/snitt/${place(target)}`, type: 'registry:component', target: place(target), content: convert(path) }],
  meta: { version },
});
const kitFiles = readdirSync(join(src, 'kit')).filter((file) => !['meta.ts', 'scroller.tsx'].includes(file));
const direct = (path) => [...readFileSync(join(src, path), 'utf8').matchAll(/from '(?:\.\.\/kit|\.)\/([\w-]+)\.tsx?'/g)].map((match) => `@snitt-ui/pieces-${match[1]}`);
const items = [
  ...kitFiles.map((file) => {
    const comment = /\/\*\*\s*([\s\S]*?)\*\//.exec(readFileSync(join(src, 'kit', file), 'utf8'))?.[1] ?? '';
    const description = comment.replace(/^\s*\* ?/gm, '').split(/\n\s*\n/)[0]?.replace(/\s+/g, ' ').trim();
    const name = file.replace(/\.tsx?$/, '');
    return item(`pieces-${name}`, `kit/${file}`, `kit/${file}`, { title: `Pieces kit: ${name}`, description, registryDependencies: [...new Set(direct(`kit/${file}`))] });
  }),
  ...pieces.map(({ id, name, title, summary, category }) =>
    item(name, `${id}.tsx`, `${name}.tsx`, { title, description: summary, categories: ['pieces', category], registryDependencies: [...new Set(direct(`${id}.tsx`))] }),
  ),
];
const registry = join(site, 'public/r');
for (const folder of [registry, join(registry, manifest.version)]) {
  mkdirSync(folder, { recursive: true });
  for (const entry of items) writeFileSync(join(folder, `${entry.name}.json`), `${JSON.stringify(entry, null, 2)}\n`);
  // The components wrote their list first. The pieces join it.
  const path = join(folder, 'registry.json');
  if (!existsSync(path)) continue;
  const list = JSON.parse(readFileSync(path, 'utf8'));
  const own = new Set(items.map(({ name }) => name));
  list.items = [
    ...list.items.filter(({ name, categories = [] }) => !own.has(name) && !categories.includes('pieces') && !name.startsWith('pieces-')),
    ...items.map(({ $schema: _schema, files, ...rest }) => ({ ...rest, files: files.map(({ content: _content, ...file }) => file) })),
  ];
  writeFileSync(path, `${JSON.stringify(list, null, 2)}\n`);
}

console.log(`Pieces: ${pieces.length} in ${new Set(pieces.map(({ category }) => category)).size} categories, ${kitFiles.length} kit files, ${((performance.now() - start) / 1000).toFixed(1)}s`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
