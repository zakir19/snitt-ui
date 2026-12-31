/**
 * Says where the project lives, everywhere at once: the website, the registry, the
 * packages, the CLI and the readmes. The address is written out in all of them, because
 * people copy these lines, so change it here and not by hand.
 *
 *   node tools/set-address.mjs https://example.com             the website
 *   node tools/set-address.mjs https://example.com owner/repo  and the source, on GitHub
 *   node tools/set-address.mjs                                 what it is now
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const packages = readdirSync(join(root, 'packages')).map((name) => `packages/${name}`);
const siteFile = 'apps/docs/app/lib/site.ts';

const now = JSON.parse(read('packages/react/package.json')).homepage;
const [address, repo] = process.argv.slice(2);
if (!address) {
  const source = JSON.parse(read('packages/react/package.json')).repository?.url;
  console.log(`Website: ${now}\nSource: ${source ?? 'not set'}`);
  process.exit();
}

const url = new URL(address);
if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash) {
  console.error('Give the start of the website, such as https://example.com. It cannot live in a folder: links start at the top.');
  process.exit(1);
}
if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo)) {
  console.error('Give the source as owner/repo.');
  process.exit(1);
}

// Generated files follow with the next build. This file and the release check speak about the placeholder itself.
const SKIP = new Set(['node_modules', '.git', '.snitt', '.react-router', 'dist', 'build', 'public', 'data', 'demos', 'coverage']);
const KEEP = new Set(['tools/set-address.mjs', 'tools/check-site.mjs', 'packages/react/docs']);
const TEXT = /\.(?:md|mjs|ts|tsx|json|yml)$/;
function files(folder = root) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (SKIP.has(entry.name) || KEEP.has(relative(root, path).replaceAll('\\', '/'))) return [];
    return entry.isDirectory() ? files(path) : TEXT.test(entry.name) ? [path] : [];
  });
}

const changed = [];
for (const path of files()) {
  const before = readFileSync(path, 'utf8');
  const after = before.replaceAll(now, url.origin);
  if (after === before) continue;
  writeFileSync(path, after);
  changed.push(relative(root, path).replaceAll('\\', '/'));
}

if (repo) {
  const source = `https://github.com/${repo}`;
  for (const directory of packages) {
    const manifest = JSON.parse(read(`${directory}/package.json`));
    const { repository: _repository, bugs: _bugs, ...rest } = manifest;
    // Beside the homepage, where people look for it.
    const entries = Object.entries(rest).flatMap(([key, value]) =>
      key === 'homepage'
        ? [[key, value], ['repository', { type: 'git', url: `git+${source}.git`, directory }], ['bugs', `${source}/issues`]]
        : [[key, value]],
    );
    writeFileSync(join(root, directory, 'package.json'), `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`);
    changed.push(`${directory}/package.json`);
  }
  const before = read(siteFile);
  const after = before.replace(/(export const SOURCE: string \| undefined = ).*;/, `$1'${source}';`);
  if (after === before && !before.includes(source)) throw new Error(`${siteFile} has no SOURCE to set.`);
  writeFileSync(join(root, siteFile), after);
  changed.push(siteFile);
}

console.log(`${now} is now ${url.origin}${repo ? `, with its source at github.com/${repo}` : ''}\n${[...new Set(changed)].map((path) => `  ${path}`).join('\n')}`);
console.log('Now run pnpm build: the website, the registry and the packages take it from here.');
