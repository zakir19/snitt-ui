/**
 * Builds the npm package from the same source the registry hands out:
 *
 *   dist/            one ES module per file, compiled by React Compiler, with types
 *   dist/styles/     the stylesheets for apps that use Tailwind CSS
 *   dist/styles.css  everything ready-made, for apps that do not
 *   docs/            the documentation as Markdown, for people and for agents
 */
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformAsync } from '@babel/core';
import tailwindcss from '@tailwindcss/vite';
import { build as buildWithVite } from 'vite';
import { manifest, readCatalog, readCategories } from '../../tools/lib/catalog.mjs';
import { componentMarkdown } from '../../tools/lib/markdown.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const src = join(root, 'src');
const dist = join(root, 'dist');
const docs = join(root, 'docs');
const HOMEPAGE = manifest.homepage;

const write = (path, content) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

/** Source files that ship. Tests, examples, docs data and blocks stay here: a block is code to copy. */
function sources(folder = src) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return ['examples', 'styles', 'blocks'].includes(entry.name) ? [] : sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.(?:test|meta)\.tsx?$/.test(entry.name) && path !== join(src, 'meta.ts') ? [path] : [];
  });
}

async function compile(path) {
  const { code } = await transformAsync(readFileSync(path, 'utf8'), {
    filename: path,
    babelrc: false,
    configFile: false,
    // The compiler has to see the code before anything else changes it.
    plugins: [['babel-plugin-react-compiler', { target: '19' }]],
    presets: [
      ['@babel/preset-react', { runtime: 'automatic' }],
      ['@babel/preset-typescript', { rewriteImportExtensions: true, onlyRemoveTypeImports: true }],
    ],
  });
  if (readFileSync(path, 'utf8').startsWith("'use client'") && !/^['"]use client['"]/.test(code)) {
    throw new Error(`${relative(root, path)} lost its 'use client' line.`);
  }
  write(join(dist, relative(src, path)).replace(/\.tsx?$/, '.js'), `${code}\n`);
}

function emitTypes() {
  return new Promise((resolve, reject) => {
    const tsc = spawn(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.build.json'], {
      cwd: root,
      stdio: 'inherit',
    });
    tsc.on('close', (code) => (code === 0 ? resolve() : reject(new Error('The types did not build.'))));
  });
}

/** Declarations still point at `./utils.ts`, which is not in the package. */
function fixDeclarations(folder = dist) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) fixDeclarations(path);
    else if (entry.name.endsWith('.d.ts')) {
      const text = readFileSync(path, 'utf8');
      writeFileSync(path, text.replace(/((?:from|import)\s*\(?\s*['"]\.{1,2}\/[^'"]+)\.tsx?(['"])/g, '$1.js$2'));
    }
  }
}

async function buildStyles() {
  // The stylesheets import each other by relative path, so they keep their places.
  cpSync(join(src, 'styles'), join(dist, 'styles'), { recursive: true });
  for (const name of readdirSync(join(src, 'components'))) {
    const own = join(src, 'components', name, `${name}.css`);
    if (existsSync(own)) cpSync(own, join(dist, 'components', name, `${name}.css`));
  }
  const entry = join(dist, 'styles.source.css');
  writeFileSync(entry, "@import 'tailwindcss' source(none);\n@import './styles/snitt.css';\n");
  await buildWithVite({
    root,
    configFile: false,
    logLevel: 'warn',
    plugins: [tailwindcss()],
    build: {
      outDir: dist,
      emptyOutDir: false,
      rollupOptions: { input: entry, output: { assetFileNames: 'styles.css' } },
    },
  });
  rmSync(entry);
}

async function writeDocs() {
  const [catalog, categories] = await Promise.all([readCatalog(), readCategories()]);
  for (const component of catalog) write(join(docs, 'components', `${component.name}.md`), componentMarkdown(component, { homepage: HOMEPAGE }));
  cpSync(join(root, '../../docs/guides'), join(docs, 'guides'), { recursive: true });
  const list = Object.entries(categories)
    .map(([key, title]) => {
      const inside = catalog.filter(({ category }) => category === key);
      return inside.length
        ? `## ${title}\n\n${inside.map(({ name, title: label, summary }) => `- [${label}](components/${name}.md): ${summary}`).join('\n')}`
        : '';
    })
    .filter(Boolean)
    .join('\n\n');
  write(join(docs, 'README.md'), `# Snitt ${manifest.version}\n\nThe documentation that matches the installed version.\n\n${list}\n`);
}

const start = performance.now();
for (const folder of [dist, docs]) if (existsSync(folder)) rmSync(folder, { recursive: true });

const files = sources();
await Promise.all([Promise.all(files.map(compile)), emitTypes(), writeDocs()]);
fixDeclarations();
await buildStyles();
console.log(`Built ${files.length} modules in ${((performance.now() - start) / 1000).toFixed(1)}s`);
