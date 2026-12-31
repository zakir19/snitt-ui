/**
 * Goes through the finished website and fails when a link or an anchor on it
 * leads nowhere.
 *
 *   node tools/check-site.mjs [apps/docs/build/client] [--release]
 *
 * With --release it also refuses a site that still has the placeholder for its address
 * anywhere: on a page, in the registry or in what agents read.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const words = process.argv.slice(2);
const isRelease = words.includes('--release');
const site = words.find((word) => !word.startsWith('--')) ?? fileURLToPath(new URL('../apps/docs/build/client', import.meta.url));

const pages = new Map();
function collect(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) collect(path);
    else if (entry.name === 'index.html') pages.set(`/${relative(site, folder).replaceAll('\\', '/')}`, readFileSync(path, 'utf8'));
  }
}
collect(site);

const anchors = new Map([...pages].map(([path, html]) => [path, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]))]));
const decode = (text) => text.replaceAll('&amp;', '&');
const problems = [];
if (isRelease) {
  // Not only the pages: the registry, the Markdown for agents and the sitemap give out the address as well.
  const still = readdirSync(site, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(?:html|json|md|txt|xml|js)$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((path) => readFileSync(path, 'utf8').includes('snitt.example'));
  if (still.length) problems.push(`${still.length} files still say snitt.example, such as ${relative(site, still[0])}. Run tools/set-address.mjs, then build again.`);
}

for (const [path, html] of pages) {
  // Examples run on these pages, and what they link to on the same page is made up.
  const hasExamples = !path.startsWith('/docs/');
  for (const [, raw] of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) {
    const href = decode(raw);
    if (/^(?:[a-z]+:|\/\/)/i.test(href) || (hasExamples && href.startsWith('#'))) continue;
    const { pathname, hash } = new URL(href, `http://site${path === '/' ? '/' : `${path}/`}`);
    const target = href.startsWith('#') ? path : decodeURIComponent(pathname).replace(/(.)\/$/, '$1');
    const file = join(site, target);
    if (!pages.has(target) && !(existsSync(file) && statSync(file).isFile())) problems.push(`${path} links to ${href}, which does not exist`);
    else if (hash.length > 1 && pages.has(target) && !anchors.get(target).has(decodeURIComponent(hash.slice(1)))) problems.push(`${path} links to ${href}, but nothing there has that id`);
  }
}

const unique = [...new Set(problems)];
if (unique.length) {
  console.error(unique.slice(0, 80).join('\n'));
  console.error(`\n${unique.length} broken links on ${pages.size} pages.`);
  process.exit(1);
}
console.log(`Links: all of them lead somewhere, on ${pages.size} pages`);
