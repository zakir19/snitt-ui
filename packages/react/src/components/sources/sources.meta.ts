import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Sources',
  category: 'ai',
  summary: 'Numbered citations in text that open a card, and the list of sources under an answer.',
  aliases: ['Citation', 'InlineCitation', 'References', 'Footnotes'],
  status: 'preview',
  anatomy: `<p>
  Returns are free for 30 days.
  <InlineCitation index={1} source={source} />
</p>
<Sources>
  <SourcesTrigger count={1} />
  <SourcesList>
    <Source index={1} source={source} />
  </SourcesList>
</Sources>`,
  parts: ['InlineCitation', 'Sources', 'SourcesTrigger', 'SourcesList', 'Source'],
  motion: 'The number you point at turns to ink, rounds off and its card opens out of it.',
  examples: [
    { id: 'answer', title: 'An answer with citations' },
    { id: 'list', title: 'The list, open' },
    { id: 'documents', title: 'Documents and page numbers', description: 'Sources without an address show as documents.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to a citation, which opens its card, and on into the card.' },
    { keys: ['Enter'], does: 'Opens or closes a card, or follows a source in the list.' },
    { keys: ['Escape'], does: 'Closes the card.' },
  ],
  accessibility: {
    handled: [
      'Each mark is named by its number and title.',
      'The card opens on hover, focus and tap, and stays while the pointer is on it.',
      'Only web, mail and same-site addresses become links.',
    ],
  },
  related: ['hover-card', 'popover'],
});
