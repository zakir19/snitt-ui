import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Marquee',
  category: 'motion',
  summary: 'A line of short things that moves slowly past, with a button that stops it.',
  aliases: ['Ticker', 'InfiniteSlider', 'LogoCloud', 'AnnouncementBar'],
  anatomy: `<Marquee aria-label="Stockists">
  <MarqueeItem>Stockholm</MarqueeItem>
  <MarqueeItem>Göteborg</MarqueeItem>
</Marquee>`,
  parts: ['Marquee', 'MarqueeItem'],
  motion:
    'It drifts past on its own and comes softly to a stop when you rest the pointer on it or press pause. A piece you can press comes loose under the pointer.',
  examples: [
    { id: 'basic', title: 'Shop news' },
    {
      id: 'links',
      title: 'With links',
      description: 'Tab stops the line and brings the link into view.',
    },
    { id: 'reverse', title: 'The other way, faster' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Reaches the pause button first, then the links. The line stands still while one is focused.' },
    { keys: ['Space', 'Enter'], does: 'Pauses or resumes, on the pause button.' },
  ],
  accessibility: {
    handled: [
      'A visible button stops the movement, which hovering alone would not give keyboard and touch users.',
      'With reduced motion it does not move: the pieces wrap onto lines and the button is gone.',
      'Screen readers and the keyboard meet every piece once. The repeats are hidden from them.',
      'It stops while it is off screen.',
    ],
    yours: [
      'Name it with `aria-label`.',
      'Children are drawn more than once, so do not give them an `id`.',
    ],
  },
  usage: {
    use: ['A strip of extras on a shop or site page: stockists, short notices, partner names.'],
    avoid: [
      'Anything people have to read or act on. It may be out of view when they look.',
      'Inside an app. A list or a Carousel lets people go at their own pace.',
    ],
  },
  related: ['carousel', 'banner'],
});
