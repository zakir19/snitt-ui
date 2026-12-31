/**
 * Everything the website shows, written from the component folders and the
 * guides:
 *
 *   apps/docs/data/     JSON for the pages, with highlighted code
 *   apps/docs/public/   llms.txt, one Markdown file per page, and the registry
 *
 *   node tools/build-docs.mjs [--skip-registry]
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { manifest, readBlockCategories, readBlocks, readCatalog, readCategories, root } from './lib/catalog.mjs';
import { highlight } from './lib/highlight.mjs';
import { componentMarkdown, readKeys } from './lib/markdown.mjs';
import { listPieces } from './lib/pieces.mjs';

const site = join(root, 'apps/docs');
const HOMEPAGE = manifest.homepage;

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
}

/** `---` lines at the top of a guide, without the need for a YAML parser. */
function readGuide(file) {
  const text = readFileSync(join(root, 'docs/guides', file), 'utf8').replace(/\r\n/g, '\n');
  const [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text) ?? [];
  if (!head) throw new Error(`${file} needs a title and a summary between --- lines.`);
  const fields = Object.fromEntries(head.split('\n').map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()]));
  return { name: file.replace('.md', ''), title: fields.title, summary: fields.summary, order: Number(fields.order), body: body.trim() };
}

const FENCE = /```(\w+)?\n([\s\S]*?)```/g;

async function guidePage(guide) {
  // Links between guides are written for the repository, where they end in .md.
  const body = guide.body.replace(/\]\((?!https?:|\/|#)([\w-]+)\.md(#[\w-]+)?\)/g, '](/docs/$1$2)');
  const code = await Promise.all(
    [...body.matchAll(FENCE)].map(async ([, language = 'text', text]) => ({ code: text.trimEnd(), lines: await highlight(text, language) })),
  );
  return { ...guide, body, code };
}

async function componentPage(component) {
  const { anatomy, examples, ...rest } = component;
  const exported = [...component.parts.map((part) => part.name), ...component.helpers.filter((item) => /^[a-z]/.test(item))].slice(0, 5);
  const importLine = (from) => `import { ${exported.join(', ')} } from '${from}/${component.name}';`;
  const block = async (code, language) => ({ code, lines: await highlight(code, language) });
  return {
    ...rest,
    keyboard: component.keyboard?.map(({ keys, does }) => ({ keys: readKeys(keys).map((key) => key.replace(/^Control\b/, 'ctrl')), does })),
    install: {
      copied: [await block(`npx shadcn@latest add @snitt-ui/${component.name}`, 'sh'), await block(importLine('@/components/ui'), 'tsx')],
      package: [await block(['npm install @snitt-ui/react', ...component.peers].join(' '), 'sh'), await block(importLine('@snitt-ui/react'), 'tsx')],
    },
    anatomy: { code: anatomy, lines: await highlight(anatomy) },
    examples: await Promise.all(examples.map(async (example) => ({ ...example, lines: await highlight(example.code) }))),
  };
}

const [catalog, categories, blocks, blockCategories] = await Promise.all([readCatalog(), readCategories(), readBlocks(), readBlockCategories()]);
const guides = readdirSync(join(root, 'docs/guides'))
  .map(readGuide)
  .sort((a, b) => a.order - b.order);

const listed = catalog.map(({ name, title, summary, category, status, aliases, related, peers }) => ({
  name,
  title,
  summary,
  category,
  status,
  aliases,
  related,
  peers,
}));
write(join(site, 'data/catalog.json'), {
  version: manifest.version,
  categories: Object.entries(categories).map(([key, title]) => ({ key, title })),
  components: listed,
  blockCategories: Object.entries(blockCategories).map(([key, title]) => ({ key, title })),
  blocks: blocks.map(({ files, ...block }) => block),
  guides: guides.map(({ name, title, summary }) => ({ name, title, summary })),
});

await Promise.all([
  ...blocks.map(async (block) =>
    write(join(site, 'data/blocks', `${block.name}.json`), {
      ...block,
      files: await Promise.all(block.files.map(async (file) => ({ ...file, lines: await highlight(file.code) }))),
    }),
  ),
  ...catalog.map(async (component) => write(join(site, 'data/components', `${component.name}.json`), await componentPage(component))),
  ...guides.map(async (guide) => write(join(site, 'data/guides', `${guide.name}.json`), await guidePage(guide))),
]);

// --- for agents --------------------------------------------------------------

const pages = catalog.map((component) => ({ ...component, markdown: componentMarkdown(component, { homepage: HOMEPAGE }) }));
for (const { name, markdown } of pages) write(join(site, 'public/components', `${name}.md`), markdown);
for (const { name, title, body } of guides) write(join(site, 'public/docs', `${name}.md`), `# ${title}\n\n${body}\n`);

const intro = `# Snitt

> React components for real products, cut from one block. Built on Base UI and Tailwind CSS 4, for React 19.2 and later. Version ${manifest.version}.

- Import each component from its own entry: \`import { Button } from '@snitt-ui/react/button'\`. Copied components are in \`@/components/ui/button\`.
- Part names, props and tokens follow shadcn/ui where it has the same component.
- State props follow Base UI: \`value\`, \`defaultValue\`, \`onValueChange\`, \`open\`, \`onOpenChange\`.
- Dates are ISO text: \`'2026-06-10'\`. Never a \`Date\`.
- Use token colours only. No \`dark:\` classes: tokens change with the mode.
- Read the page of a component before you use it. Do not guess props.
- To copy instead of install: tell the shadcn CLI once per project where Snitt is, with \`npx shadcn@latest registry add "@snitt-ui=${HOMEPAGE}/r/{name}.json"\`, then \`npx shadcn@latest add @snitt-ui/<name>\`.
- \`@snitt-ui/pieces\` is the second collection: animated parts, one idea each. Its lists are in ${HOMEPAGE}/pieces/<category>.md, for the categories ${[...new Set(listPieces().map((id) => id.split('/')[0]))].join(', ')}.`;

const byCategory = Object.entries(categories)
  .map(([key, title]) => ({ title, items: catalog.filter(({ category }) => category === key) }))
  .filter(({ items }) => items.length);

write(
  join(site, 'public/llms.txt'),
  `${intro}

## Guides

${guides.map(({ name, title, summary }) => `- [${title}](${HOMEPAGE}/docs/${name}.md): ${summary}`).join('\n')}

## Blocks

Whole screens to start from. Copy one with \`npx shadcn@latest add @snitt-ui/block-<name>\`.

${blocks.map(({ name, title, summary }) => `- ${title} (\`block-${name}\`): ${summary}`).join('\n')}

${byCategory
  .map(({ title, items }) => `## ${title}\n\n${items.map((item) => `- [${item.title}](${HOMEPAGE}/components/${item.name}.md): ${item.summary}`).join('\n')}`)
  .join('\n\n')}
`,
);
write(
  join(site, 'public/llms-full.txt'),
  `${intro}\n\n${[...guides.map(({ title, body }) => `# ${title}\n\n${body}`), ...pages.map(({ markdown }) => markdown.trim())].join('\n\n---\n\n')}\n`,
);

if (!process.argv.includes('--skip-registry')) {
  const { status } = spawnSync(process.execPath, [join(root, 'tools/build-registry.mjs')], { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}
console.log(`Docs: ${catalog.length} components, ${blocks.length} blocks, ${guides.length} guides`);
