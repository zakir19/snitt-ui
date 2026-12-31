import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Typography',
  category: 'layout',
  summary: 'Headings, text, quotes, lists and inline code in one type scale.',
  aliases: ['Heading', 'Text', 'Lead', 'Blockquote', 'List', 'Code', 'ReadMore', 'LineClamp', 'Truncate'],
  anatomy: `<Heading level={2}>Rain jackets</Heading>
<Text size="lg" tone="muted">Dry in any weather.</Text>
<List>
  <ListItem>Taped seams</ListItem>
</List>`,
  parts: ['Heading', 'Text', 'ExpandableText', 'Blockquote', 'List', 'ListItem', 'InlineCode'],
  motion: 'Press “Show more” and the text grows open, pushing what follows down smoothly. Nothing else moves.',
  examples: [
    { id: 'article', title: 'A title and its text' },
    {
      id: 'sizes',
      title: 'Meaning and size',
      description: 'The level is the place in the outline. The size is how it looks. Choose them apart.',
    },
    { id: 'expandable', title: 'Show more', description: 'For reviews and descriptions whose length you do not know.' },
    { id: 'quote', title: 'Quote' },
    { id: 'lists', title: 'Lists and code' },
  ],
  keyboard: [{ keys: ['Enter'], does: 'Shows or hides the rest of an expandable text. Space does the same.' }],
  accessibility: {
    handled: [
      'Headings are real `h1` to `h6` elements whatever size they are.',
      'Clamped text stays in the page, so screen readers reach all of it.',
      'The “Show more” button appears only when something is hidden, and says whether it is open.',
    ],
    yours: [
      'Keep heading levels in order, without skipping one.',
      'Do not put links or buttons in text that is clamped: they can end up focusable but out of sight.',
    ],
  },
  usage: {
    avoid: ['Styling HTML that comes from a CMS or Markdown. Use `Prose` for that.'],
  },
  related: ['prose', 'highlight', 'kbd'],
});
