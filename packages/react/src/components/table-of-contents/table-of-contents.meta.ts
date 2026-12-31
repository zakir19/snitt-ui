import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Table of contents',
  category: 'navigation',
  summary: 'Links to the headings of a page, with a mark that stretches over everything you can see.',
  aliases: ['TOC', 'Scrollspy', 'On this page', 'Anchor navigation'],
  anatomy: `<TableOfContents
  headings={headings} // each with the id of a heading, a title and a level
/>`,
  parts: ['TableOfContents'],
  motion:
    'The mark covers everything on screen and stretches as you read.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Scroll the text to move the mark, or choose a heading to jump to it.' },
    { id: 'nested', title: 'Levels', description: 'Deeper headings are indented. Long ones wrap.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the next heading link.' },
    { keys: ['Enter'], does: 'Jumps to the heading and carries on reading from there.' },
  ],
  accessibility: {
    handled: [
      'A navigation landmark named by its title, with nested lists for nested headings.',
      'The first section on screen has `aria-current="location"`.',
      'After a jump, focus moves to the heading. With reduced motion the jump is instant.',
    ],
    yours: ['Give every heading a unique `id`.', 'Set `scroll-margin-top` on headings if something fixed covers the top.'],
  },
  usage: {
    use: ['A long page with several headings, such as a guide or a policy.'],
    avoid: ['A page with one or two headings.', 'Moving between pages. Use Sidebar.'],
  },
  related: ['sidebar', 'breadcrumb'],
});
