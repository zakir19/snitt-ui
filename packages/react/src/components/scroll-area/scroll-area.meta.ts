import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Scroll area',
  category: 'layout',
  summary: 'A box that scrolls, with thin bars and faded edges that show there is more.',
  aliases: ['ScrollView', 'Scrollbar'],
  anatomy: `<ScrollArea className="h-64" viewportProps={{ 'aria-label': 'Activity' }}>
  …
</ScrollArea>`,
  parts: ['ScrollArea', 'ScrollBar'],
  motion:
    'Bars appear while you scroll and leave when you stop. Point at one and it fills out. An edge fades only while there is more in that direction.',
  examples: [
    { id: 'basic', title: 'A long list' },
    { id: 'horizontal', title: 'Sideways' },
    { id: 'both', title: 'Both ways' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Focuses the box when its content overflows.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Scrolls, the way any scrolling box does.' },
  ],
  accessibility: {
    handled: ['Scrolling is the browser’s own, so wheels, touch, keys and screen readers work as usual.'],
    yours: ['Name it with `viewportProps={{ "aria-label": … }}` when it holds nothing else that can be focused.'],
  },
  usage: {
    use: ['A bounded list or table inside a page that should not grow forever.'],
    avoid: ['The page itself. Let the browser scroll it.'],
  },
  related: ['resizable', 'table', 'virtual-list'],
});
