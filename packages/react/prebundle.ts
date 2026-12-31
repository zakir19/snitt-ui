import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);

/** Every entry point of a package, as import specifiers. */
function entryPoints(name: string): string[] {
  const file = require.resolve(`${name}/package.json`);
  const { exports } = JSON.parse(readFileSync(file, 'utf8')) as { exports: Record<string, unknown> };
  return Object.keys(exports)
    .filter((key) => key !== '.' && key !== './package.json' && !key.includes('*'))
    .map((key) => key.replace('.', name));
}

/** React Aria exports `./*`, so its parts have to be read from disk. */
function ariaParts(): string[] {
  const folder = join(dirname(require.resolve('react-aria-components/package.json')), 'dist/exports');
  return readdirSync(folder)
    .filter((file) => /^[A-Z]\w*\.mjs$/.test(file))
    .map((file) => `react-aria-components/${file.replace('.mjs', '')}`);
}

/**
 * Dependencies Vite should bundle before the first page loads. One it finds
 * later makes it reload the page, which breaks a test or a screenshot halfway.
 */
export const prebundle: string[] = [
  ...entryPoints('@base-ui/react'),
  ...ariaParts(),
  '@internationalized/date',
  '@tanstack/react-table',
  '@tanstack/react-table/flex-render',
  '@tanstack/react-table/static-functions',
  '@tanstack/react-virtual',
  'class-variance-authority',
  'cn',
  'cn/config',
  'lucide-react',
  'marked',
  'react',
  'react-aria-components',
  'react-dom',
  'react-dom/client',
  'react-resizable-panels',
  'react/jsx-dev-runtime',
  'react/jsx-runtime',
  'recharts',
  'uqr',
];
