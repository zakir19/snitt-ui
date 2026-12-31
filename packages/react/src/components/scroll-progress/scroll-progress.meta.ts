import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Scroll progress',
  category: 'navigation',
  summary: 'Shows how far through a long text you have read, one piece for each section.',
  aliases: ['ReadingProgress', 'ScrollIndicator', 'ProgressiveScroll'],
  anatomy: `<ScrollProgress sections={sections}>
  <ScrollProgressLabel />
  <ScrollProgressTrack />
</ScrollProgress>`,
  parts: ['ScrollProgress', 'ScrollProgressTrack', 'ScrollProgressLabel'],
  motion:
    'The bar fills exactly as far as you have scrolled. The section you are reading comes loose from the rest, and its name rolls into place.',
  examples: [
    {
      id: 'basic',
      title: 'Sections of an article',
      description: 'Give it the `id` of each section. Press a piece to go there.',
    },
    {
      id: 'single',
      title: 'One bar',
      description: 'Without sections it follows one element by its `id`, or the whole page.',
    },
    { id: 'track', title: 'Only the bar' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through the pieces of the bar, one section at a time.' },
    { keys: ['Enter'], does: 'Goes to the section and carries on reading from there.' },
  ],
  accessibility: {
    handled: [
      'With sections, each piece is a link named after its section, and the current one is marked.',
      'Without sections, it is a progress bar with a value. It is never announced while you scroll.',
      'The current section is taller as well as marked, so it does not depend on colour.',
    ],
    yours: ['Give the sections real headings. The bar adds to them and does not replace them.'],
  },
  usage: {
    use: ['Long guides, terms and articles where people want to know how much is left.'],
    avoid: [
      'Work that is under way. Use Progress.',
      'A list of headings to move around in. Use Table of contents.',
      'Short pages. There is nothing to measure.',
    ],
  },
  related: ['table-of-contents', 'progress', 'scroll-area'],
});
