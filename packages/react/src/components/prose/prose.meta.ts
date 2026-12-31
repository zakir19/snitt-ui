import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Prose',
  category: 'layout',
  summary: 'Styles the HTML of an article from a CMS or Markdown with the type scale of your app.',
  aliases: ['Typeset', 'TypographyStylesProvider', 'Article', 'RichText', 'MarkdownStyles'],
  anatomy: `<Prose>
  <h2>Washing wool</h2>
  <p>…</p>
</Prose>`,
  parts: ['Prose'],
  motion: 'Point at a link and its underline thickens. Open a folded section and it grows instead of jumping.',
  examples: [
    { id: 'article', title: 'An article' },
    { id: 'table', title: 'Tables and code', description: 'Wide tables scroll on their own. Code wraps.' },
    { id: 'sizes', title: 'Sizes', description: 'The type follows the width of its container. Set a size to pin it.' },
    {
      id: 'skip',
      title: 'Leave something alone',
      description: 'Put `data-not-prose` on a part that brings its own styles.',
    },
  ],
  accessibility: {
    handled: ['Links are underlined, so they do not depend on colour.', 'Heading jumps leave room for a sticky header.'],
    yours: [
      'The HTML keeps its own meaning: heading levels, table headers and image descriptions come from your content.',
      'Clean HTML you did not write before you put it on the page. Prose styles it and does not check it.',
    ],
  },
  usage: {
    use: ['Content you do not control element by element.'],
    avoid: ['Screens you build yourself. Use the typography components.'],
  },
  related: ['typography', 'markdown'],
});
