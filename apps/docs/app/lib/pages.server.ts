/** What each page is called in a search result. Loaders use it, so none of these words are sent to the browser. */
import { BLOCKS, COMPONENTS, GUIDES, PIECES } from './search-names.ts';
import type { Page } from './meta.ts';
import type { BlockEntry, CatalogEntry, GuideEntry, PieceEntry } from './data.server.ts';

/** As much of a description as a search result shows. */
const ROOM = 160;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** “Date picker” in the middle of a sentence. “QR code” and “JSON viewer” stay as they are. */
const inSentence = (title: string) => (/^[A-Z]{2}/.test(title) ? title : title.charAt(0).toLowerCase() + title.slice(1));

/** The first sentence always stays. The others follow as far as there is room. */
function fill(first: string, ...more: string[]): string {
  let text = first;
  for (const sentence of more) if (text.length + 1 + sentence.length <= ROOM) text += ` ${sentence}`;
  return text;
}

export function componentPage({ name, title, summary, examples, keyboard }: CatalogEntry & { examples: unknown[]; keyboard?: unknown[] }): Page {
  const count = `${examples.length} ${examples.length === 1 ? 'example' : 'examples'}`;
  return {
    title: `React ${COMPONENTS[name] ?? `${inSentence(title)} component`}`,
    description: fill(summary, `A free React component with ${count}${keyboard?.length ? ' and keyboard support' : ''}.`, 'Copy the code or install it from npm.', 'Free and open source.'),
    trail: [
      ['Components', '/components'],
      [title, `/components/${name}`],
    ],
  };
}

export function blockPage({ name, title, summary, uses }: BlockEntry): Page {
  const kind = BLOCKS[name] ?? inSentence(title);
  return {
    title: `React ${kind} template`,
    description: fill(summary, `A free React template made from ${uses.length} components.`, 'Copy the code and change it.', 'Free and open source.'),
    trail: [
      ['Blocks', '/blocks'],
      [title, `/blocks/${name}`],
    ],
  };
}

export function piecePage({ name, category, title, summary }: PieceEntry, group: string): Page {
  const kind = PIECES[category]?.one ?? 'animated React component';
  return {
    title: `${title}, ${kind}`,
    description: fill(summary, `${capital(kind)} in one file, free to copy.`, 'Free, in one file.'),
    trail: [
      ['Pieces', '/pieces'],
      [group, `/pieces/${category}`],
      [title, `/pieces/${category}/${name}`],
    ],
  };
}

export function pieceCategoryPage({ key, title, count }: { key: string; title: string; count: number }, pieces: { title: string }[]): Page {
  const kinds = PIECES[key]?.all ?? `animated React ${title.toLowerCase()}`;
  const first = count === 1 ? `A free ${PIECES[key]?.one ?? kinds} in one file that needs nothing but React.` : `${count} free ${kinds}, each in one file that needs nothing but React.`;
  const names = new Intl.ListFormat('en-GB').format(pieces.slice(0, 3).map((piece) => piece.title));
  const named = fill(first, `Try ${names}, then copy the code.`);
  return {
    title: capital(kinds),
    // Long names do not fit. Then it does without them.
    description: named === first ? `${first} Try ${count === 1 ? 'it' : 'them'} here, then copy the code.` : named,
    trail: [
      ['Pieces', '/pieces'],
      [title, `/pieces/${key}`],
    ],
  };
}

export function guidePage({ name, title, summary }: GuideEntry): Page {
  const known = GUIDES[name];
  return { title: known?.title ?? title, description: known?.description ?? summary, trail: [[title, `/docs/${name}`]] };
}
