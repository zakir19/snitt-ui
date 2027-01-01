/**
 * Goes through the finished website and fails when a link or an anchor on it
 * leads nowhere, or when a search engine would be told nothing, or the wrong thing, about a page.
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

// What a search result is made of. Longer titles and descriptions are cut off there, and a shorter description leaves room unused.
const TITLE = 62;
const DESCRIPTION = [70, 165];
const sitemap = existsSync(join(site, 'sitemap.xml')) ? readFileSync(join(site, 'sitemap.xml'), 'utf8') : '';
const listed = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname));
const plain = (text = '') => decode(text).replaceAll('&#x27;', "'").replaceAll('&quot;', '"');
const seen = { title: new Map(), description: new Map() };
let found = 0;
for (const [path, html] of pages) {
  if (/<meta name="robots" content="noindex"/.test(html)) {
    if (listed.has(path)) problems.push(`${path} is hidden from search engines, but the sitemap lists it`);
    continue;
  }
  found += 1;
  const title = plain(/<title>([^<]*)<\/title>/.exec(html)?.[1]);
  const description = plain(/<meta name="description" content="([^"]*)"/.exec(html)?.[1]);
  if (!title || title.length > TITLE) problems.push(`${path} has a title of ${title.length} characters, and ${TITLE} fit: ${title}`);
  if (description.length < DESCRIPTION[0] || description.length > DESCRIPTION[1]) {
    problems.push(`${path} has a description of ${description.length} characters, and it takes ${DESCRIPTION.join(' to ')}: ${description}`);
  }
  for (const [kind, text] of Object.entries({ title, description })) {
    if (seen[kind].has(text)) problems.push(`${path} has the same ${kind} as ${seen[kind].get(text)}: ${text}`);
    seen[kind].set(text, path);
  }
  const headings = html.match(/<h1\b/g)?.length ?? 0;
  if (headings !== 1) problems.push(`${path} has ${headings} main headings, and it takes one`);
  if (!listed.has(path)) problems.push(`${path} is missing from the sitemap`);
  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
  if (!canonical || new URL(canonical).pathname !== path) problems.push(`${path} says its address is ${canonical}`);
  const facts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!facts.length) problems.push(`${path} has no structured data`);
  for (const [, text] of facts) {
    try {
      JSON.parse(text);
    } catch {
      problems.push(`${path} has structured data that cannot be read`);
    }
  }
}

const unique = [...new Set(problems)];
if (unique.length) {
  console.error(unique.slice(0, 80).join('\n'));
  console.error(`\n${unique.length} problems on ${pages.size} pages.`);
  process.exit(1);
}
console.log(`Links: all of them lead somewhere, on ${pages.size} pages`);
console.log(`Search: ${found} pages have a title, a description and an address of their own`);
