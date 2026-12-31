import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Config } from '@react-router/dev/config';
import type { Catalog, PieceCatalog } from './app/lib/data.server.ts';
import { SITE } from './app/lib/site.ts';

const catalog = JSON.parse(readFileSync(new URL('./data/catalog.json', import.meta.url), 'utf8')) as Catalog;
const pieces = JSON.parse(readFileSync(new URL('./data/pieces.json', import.meta.url), 'utf8')) as PieceCatalog;

/** Every page is a file. There is no server to run or to patch. */
export default {
  ssr: false,
  prerender: {
    concurrency: 4,
    paths: ({ getStaticPaths }) => [
      ...getStaticPaths(),
      ...catalog.components.map(({ name }) => `/components/${name}`),
      ...catalog.blocks.flatMap(({ name }) => [`/blocks/${name}`, `/preview/${name}`]),
      ...pieces.categories.map(({ key }) => `/pieces/${key}`),
      ...pieces.pieces.map(({ category, name }) => `/pieces/${category}/${name}`),
      ...catalog.guides.map(({ name }) => `/docs/${name}`),
    ],
  },
  buildEnd: ({ reactRouterConfig: { buildDirectory } }) => {
    const client = join(buildDirectory, 'client');
    // The name static hosts look for when an address does not exist.
    copyFileSync(join(client, '404/index.html'), join(client, '404.html'));
    // For search engines. A preview is one screen without a frame, meant to be seen inside another page.
    const pages = readdirSync(client, { recursive: true, withFileTypes: true })
      .filter(({ name }) => name === 'index.html')
      .map(({ parentPath }) => `/${relative(client, parentPath).replaceAll('\\', '/')}`)
      .filter((path) => path !== '/404' && !path.startsWith('/preview/'))
      .toSorted();
    const list = pages.map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n');
    writeFileSync(join(client, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list}\n</urlset>\n`);
    writeFileSync(join(client, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  },
} satisfies Config;
