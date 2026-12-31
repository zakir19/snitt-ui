/** Turns our TypeScript into what npm gets. Shared by the packages. */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join, relative } from 'node:path';
import { transformAsync } from '@babel/core';

/** One ES module per source file, with React Compiler. */
export async function compile(path, { src, dist }) {
  const source = readFileSync(path, 'utf8');
  const { code } = await transformAsync(source, {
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
  if (source.startsWith("'use client'") && !/^['"]use client['"]/.test(code)) throw new Error(`${relative(src, path)} lost its 'use client' line.`);
  const target = join(dist, relative(src, path)).replace(/\.tsx?$/, '.js');
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${code}\n`);
}

/** Type declarations, with the options of tsconfig.build.json. */
export function emitTypes(root) {
  return new Promise((resolve, reject) => {
    const tsc = spawn(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.build.json'], { cwd: root, stdio: 'inherit' });
    tsc.on('close', (code) => (code === 0 ? resolve() : reject(new Error('The types did not build.'))));
  });
}

/** Declarations still point at `./utils.ts`, which is not in the package. */
export function fixDeclarations(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) fixDeclarations(path);
    else if (entry.name.endsWith('.d.ts')) {
      const text = readFileSync(path, 'utf8');
      writeFileSync(path, text.replace(/((?:from|import)\s*\(?\s*['"]\.{1,2}\/[^'"]+)\.tsx?(['"])/g, '$1.js$2'));
    }
  }
}
