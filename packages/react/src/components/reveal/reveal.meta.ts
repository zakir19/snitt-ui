import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Reveal',
  category: 'motion',
  summary: 'Brings content in, once, when it is scrolled to.',
  aliases: ['ScrollReveal', 'FadeIn', 'InView', 'AnimateOnScroll'],
  anatomy: `<RevealGroup>
  <Reveal>…</Reveal>
  <Reveal>…</Reveal>
</RevealGroup>`,
  parts: ['Reveal', 'RevealGroup'],
  motion:
    'When you scroll to it, it rises a few pixels and fades in, once. Things reached together follow each other closely. What you can already see never moves.',
  examples: [
    {
      id: 'basic',
      title: 'A section further down',
      description: 'Scroll the list. Each part comes in the first time you reach it, and stays.',
    },
    {
      id: 'group',
      title: 'A group',
      description: 'Inside `RevealGroup`, things reached together start a moment apart.',
    },
  ],
  accessibility: {
    handled: [
      'The content is in the page and readable by a screen reader all along.',
      'Without JavaScript, when printing and on the first screen nothing is ever hidden.',
      'Focus moving into hidden content shows it at once.',
      'With reduced motion it only fades.',
    ],
    yours: ['Do not put something people need at once, such as an error or a price, behind a scroll.'],
  },
  usage: {
    use: ['A marketing or story page where a few large blocks are read in order.'],
    avoid: [
      'Apps, dashboards, tables and forms. People come back to them to work, and waiting for content to arrive is in the way.',
      'Anything on the first screen. It is left alone, so wrapping it does nothing.',
      'Every paragraph and row. When everything moves, nothing is pointed out.',
      'Lists that load more while you scroll. Rows should be there when you get to them.',
    ],
  },
  related: ['infinite-scroll', 'auto-height'],
});
