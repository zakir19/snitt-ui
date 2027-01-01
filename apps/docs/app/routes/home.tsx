import type { Route } from './+types/home.ts';
import { getCatalog, getPieces } from '../lib/data.server.ts';
import { Home } from '../home/page.tsx';
import { SHOWN } from '../home/pieces.tsx';
import fells from '../home/pictures/fells.webp';
import fellsTall from '../home/pictures/fells-tall.webp';
import share from '../home/share.jpg';
import { siteFacts } from '../lib/site-facts.ts';
import { GOOGLE_PROOF, SITE } from '../lib/site.ts';
import sizes from '../sizes.json';
import grotesk from '../fonts/schibsted-grotesk-latin.woff2?url';
import wide from '../fonts/snitt-wide-latin.woff2?url';

/** What is seen first may not come late: the letters, and the picture in the window. */
export const links: Route.LinksFunction = () => [
  { rel: 'preload', href: grotesk, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
  { rel: 'preload', href: wide, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
  { rel: 'preload', href: fellsTall, as: 'image', type: 'image/webp', media: '(max-width: 680px)' },
  { rel: 'preload', href: fells, as: 'image', type: 'image/webp', media: '(min-width: 681px)' },
];

export async function loader() {
  const [{ version, categories, components, blocks }, { pieces }] = await Promise.all([getCatalog(), getPieces()]);
  const weights = Object.values(sizes.pieces).toSorted((a, b) => a - b);
  const middle = Math.ceil(weights[Math.floor(weights.length / 2)] ?? 0);
  return {
    version,
    // Counted and measured, never typed.
    components: components.length,
    blocks: blocks.length,
    pieces: pieces.length,
    weight: `Half of them weigh under ${middle} kB, the heaviest ${Math.ceil(weights.at(-1) ?? 0)}.`,
    heights: Object.fromEntries(pieces.filter(({ name }) => SHOWN.some((shown) => shown.name === name)).map(({ name, height }) => [name, height])),
    groups: categories.map(({ key, title }) => ({
      title,
      items: components.filter(({ category }) => category === key).map(({ name, title: label }) => ({ name, title: label })),
    })),
  };
}

const TITLE = 'Snitt. React components cut from one block';
/** In search results, where nobody has seen the page yet, it first says what this is. */
const SEARCH_TITLE = 'Snitt UI, a free React component library';
const DESCRIPTION = 'Free React components that already look like one product. Give them your colour and they all follow. Open source, and yours to change.';

export const meta = ({ loaderData }: Route.MetaArgs) => [
  { title: SEARCH_TITLE },
  { name: 'description', content: DESCRIPTION },
  { name: 'theme-color', content: '#0a0a0a' },
  { name: 'google-site-verification', content: GOOGLE_PROOF },
  { property: 'og:title', content: TITLE },
  { property: 'og:description', content: DESCRIPTION },
  { property: 'og:type', content: 'website' },
  { property: 'og:site_name', content: 'Snitt' },
  { property: 'og:image', content: `${SITE}${share}` },
  { property: 'og:image:alt', content: 'React components cut from one block. Below it a small shop in a window, with mountains at dusk behind it.' },
  { name: 'twitter:card', content: 'summary_large_image' },
  ...(loaderData ? [siteFacts({ description: DESCRIPTION, version: loaderData.version })] : []),
];

export default function HomeRoute({ loaderData }: Route.ComponentProps) {
  return <Home {...loaderData} />;
}
