import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Glider',
  category: 'motion',
  summary: 'A piece that slides to whichever item is active, stretching on its way.',
  aliases: ['SlidingIndicator', 'ActiveIndicator', 'AnimatedBackground', 'MagicMove', 'LayoutId'],
  anatomy: `<div className="relative isolate">
  <a aria-current="page">Orders</a>
  <a>Customers</a>
  <Glider match="[aria-current=page]" />
</div>`,
  parts: ['Glider'],
  motion:
    'The front edge leaves first and the back catches up, so the piece stretches on its way. Change your mind halfway and it bends towards the new place.',
  examples: [
    {
      id: 'basic',
      title: 'Under the current link',
      description:
        'Point `match` at the attribute that marks the active item. With `invert` the text changes colour exactly at the edge of the piece.',
    },
    { id: 'vertical', title: 'A highlight that follows', description: 'Use the quick pace for a highlight that chases the pointer or the arrow keys.' },
  ],
  accessibility: {
    handled: ['It is hidden from assistive technology.', 'With reduced motion it appears in place instead of sliding.'],
    yours: [
      'Mark the active item for everyone, with `aria-current`, `aria-selected` or `aria-pressed`.',
      'An inverting glider is hidden in forced colours, so style the active item for that mode.',
    ],
  },
  related: ['toggle-group', 'tabs', 'dropdown-menu'],
});
