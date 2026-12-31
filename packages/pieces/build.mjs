/** Builds the npm package: one ES module per piece, compiled by React Compiler, with types. */
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile, emitTypes, fixDeclarations } from '../../tools/lib/compile.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const src = join(root, 'src');
const dist = join(root, 'dist');
const start = performance.now();

const sources = (folder = src) =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.demo.tsx') ? [path] : [];
  });

if (existsSync(dist)) rmSync(dist, { recursive: true });
const files = sources();
const types = emitTypes(root);
// A few at a time keeps the memory flat with a thousand files.
for (let index = 0; index < files.length; index += 40) await Promise.all(files.slice(index, index + 40).map((path) => compile(path, { src, dist })));
await types;
fixDeclarations(dist);
console.log(`Built ${files.length} modules in ${((performance.now() - start) / 1000).toFixed(1)}s`);
