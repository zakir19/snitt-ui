import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.react-router', 'coverage', 'public']);
const STAMP = /^\/\/ snitt ([\w/-]+) (\d+\.\d+\.\d+[\w.-]*) ([\da-f]{10})\./m;

/**
 * Reads the line the registry puts at the top of a file. `data-grid/filters` is
 * one file of the item `data-grid`.
 */
export function readStamp(content) {
  const stamp = STAMP.exec(content.slice(0, 400));
  return stamp ? { name: stamp[1], item: stamp[1].split('/')[0], version: stamp[2], hash: stamp[3] } : undefined;
}

/** A problem the person can do something about, so it is shown without a stack trace. */
export class UserError extends Error {}

/** Reads components.json, which the shadcn CLI wrote when the project was set up. */
export function readProject(cwd) {
  const file = join(cwd, 'components.json');
  if (!existsSync(file)) {
    throw new UserError('There is no components.json here. Run this in the folder where you ran `npx shadcn init`.');
  }
  let config;
  try {
    config = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new UserError(`components.json is not valid JSON: ${error.message}`);
  }
  if (config.tsx === false) {
    throw new UserError('Upgrading works on TypeScript files. This project copies components as JavaScript.');
  }
  const { components = '@/components', utils = '@/lib/utils', ui, lib, hooks } = config.aliases ?? {};
  return {
    cwd,
    aliases: {
      components,
      ui: ui ?? `${components}/ui`,
      lib: lib ?? utils.replace(/\/[^/]+$/, ''),
      hooks: hooks ?? `${components.replace(/\/[^/]+$/, '')}/hooks`,
      utils,
    },
    prefix: config.tailwind?.prefix || '',
  };
}

/** Finds every copied file by the line the registry puts at the top of it. */
export function findCopies(cwd) {
  const copies = [];
  const visit = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP.has(entry.name) && !entry.name.startsWith('.')) visit(join(folder, entry.name));
      } else if (/\.tsx?$/.test(entry.name)) {
        const path = join(folder, entry.name);
        const content = readFileSync(path, 'utf8');
        const stamp = readStamp(content);
        if (stamp) copies.push({ ...stamp, path, shown: relative(cwd, path).replaceAll('\\', '/'), content });
      }
    }
  };
  visit(cwd);
  return copies.sort((a, b) => a.name.localeCompare(b.name));
}

const USE_CLIENT = /^['"]use client['"];?\s*\n/;
export const hasUseClient = (source) => USE_CLIENT.test(source);

/** Turns registry source into what the shadcn CLI writes in this project. */
export function localise(source, { aliases }, keepsUseClient = true) {
  const local = source.replace(/(['"])@\/registry\/snitt\/([^'"]+)\1/g, (_, quote, path) => {
    if (path === 'lib/utils') return `${quote}${aliases.utils}${quote}`;
    const [area, ...rest] = path.split('/');
    return `${quote}${aliases[area] ?? `@/${area}`}/${rest.join('/')}${quote}`;
  });
  return keepsUseClient ? local : local.replace(USE_CLIENT, '');
}
