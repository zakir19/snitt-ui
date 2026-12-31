import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Banner',
  category: 'feedback',
  summary: 'One message across the top of a page or section, with an action and a dismiss.',
  aliases: ['AnnouncementBar', 'PageAlert', 'TopBar', 'CookieBar'],
  anatomy: `<Banner>
  <BannerContent>Winter prices start on Monday.</BannerContent>
  <BannerClose />
</Banner>`,
  parts: ['Banner', 'BannerContent', 'BannerClose'],
  motion:
    'It slides out from under the top edge and the page makes room. Dismiss it and the page moves back up.',
  examples: [
    {
      id: 'basic',
      title: 'Across the top of a page',
      description: 'Keep `open` in your own storage, so a dismissed banner stays dismissed.',
    },
    { id: 'tones', title: 'Tones' },
    { id: 'section', title: 'In a section', description: 'Give it rounded corners when it sits inside a card.' },
  ],
  accessibility: {
    handled: [
      'It is a region with a name, so screen reader users can jump to it.',
      'When it appears later, its words are read out without moving focus. Destructive ones interrupt.',
      'Dismissing it from the keyboard moves focus to the next control on the page.',
    ],
    yours: ['Do not let it be the only place something important is said.'],
  },
  usage: {
    use: ['News for everyone on the page: a sale, an outage, a trial ending.'],
    avoid: ['Something about one form or one item. Use an alert.'],
  },
  related: ['alert', 'toast'],
});
