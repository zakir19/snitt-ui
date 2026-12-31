import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Virtual list',
  category: 'collections',
  summary: 'A very long list that stays quick, with group headings, keyboard support and a way to follow new items.',
  aliases: ['VirtualizedList', 'Virtualizer', 'WindowedList'],
  status: 'preview',
  anatomy: `<VirtualList aria-label="Orders" items={orders} getKey={(order) => order.id} className="h-80">
  {(order) => <div className="px-3 py-2">{order.id}</div>}
</VirtualList>`,
  parts: ['VirtualList'],
  motion:
    'A group name holds on at the top and comes loose until the next one pushes it off. New items fade in where they land, and a button rises to take you back to the latest.',
  examples: [
    { id: 'basic', title: 'Ten thousand customers', description: 'Pass the items and draw one. Rows can be any height.' },
    { id: 'groups', title: 'Grouped', description: 'Name the group of each item with `groupBy` and keep a group together.' },
    { id: 'follow', title: 'Newest at the end', description: 'With `follow` the list stays at the end until you scroll away.' },
    { id: 'older', title: 'Older items on demand', description: 'Add items above with `onStartReached`. What you are reading stays put. Give `getKey`.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to one item, then into what it holds, then out.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves to the item above or below.' },
    { keys: ['PageUp', 'PageDown'], does: 'Moves by a screen of items.' },
    { keys: ['Home', 'End'], does: 'Moves to the first or last item.' },
  ],
  accessibility: {
    handled: [
      'Each item says its place and how many there are, though only some are on the page.',
      'The focused item stays on the page while you scroll, so focus is never lost.',
      'New items that arrive out of view are announced.',
    ],
    yours: [
      'Name the list with `aria-label` or `aria-labelledby`.',
      'A screen reader in browse mode only reads what is on the page. Offer search or pages too.',
    ],
  },
  usage: {
    use: ['Hundreds of items or more in a box that scrolls, such as logs, people or files.'],
    avoid: ['A few dozen items. A plain list is simpler and reads better.', 'A page that loads more as you go. Use Infinite scroll.'],
  },
  related: ['infinite-scroll', 'data-grid', 'scroll-area'],
});
