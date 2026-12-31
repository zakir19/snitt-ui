import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Highlight',
  category: 'data',
  summary: 'Marks the words someone searched for inside a piece of text.',
  aliases: ['Mark', 'Highlighter', 'HighlightText', 'Marker'],
  anatomy: `<Highlight query="jacket">Rain jacket</Highlight>`,
  parts: ['Highlight', 'Mark'],
  motion: 'Search results are marked at once. Ask for a drawn mark and the marker sweeps across the words one time.',
  examples: [
    { id: 'search', title: 'Search results', description: 'Mark what was typed. Accents and capitals do not matter.' },
    { id: 'words', title: 'Several words' },
    { id: 'drawn', title: 'Drawn once', description: 'For a phrase in a sentence that should be noticed. Not for search.' },
  ],
  accessibility: {
    handled: [
      'Matches are real `<mark>` elements, and the text reads exactly as it did without them.',
      'The text is never read as HTML, so a search word cannot inject markup.',
      'In contrast themes the marks use the system’s own highlight colours.',
    ],
    yours: ['Say how many results there are. A mark alone is not announced by most screen readers.'],
  },
  usage: {
    use: ['Showing why a row matched a search.'],
    avoid: ['Emphasis in running text. Use `<strong>` or `<em>`.'],
  },
  related: ['search-field', 'typography'],
});
