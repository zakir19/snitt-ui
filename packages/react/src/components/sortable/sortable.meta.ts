import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Sortable',
  category: 'collections',
  summary: 'A list or grid that people put in their own order.',
  aliases: ['DragAndDrop', 'ReorderList', 'Reorder', 'DndList'],
  anatomy: `<Sortable aria-label="Featured products" onReorder={setOrder}>
  <SortableItem value="shell" label="Shell jacket">
    <SortableHandle />
    Shell jacket
    <SortableMenu />
  </SortableItem>
</Sortable>`,
  parts: ['Sortable', 'SortableItem', 'SortableHandle', 'SortableMenu'],
  motion:
    'What you pick up comes loose and lifts, and a slot opens where it will land. Let go and it flies there with the speed of your hand.',
  examples: [
    { id: 'basic', title: 'Reorder a list', description: 'Drag the grip, or use the menu to move without dragging.' },
    {
      id: 'whole-item',
      title: 'The whole row',
      description: 'Without a handle the row itself is picked up. On a touch screen, hold it for a moment first.',
    },
    { id: 'grid', title: 'A grid' },
    { id: 'horizontal', title: 'A row' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the next handle, or the next item when there is no handle.' },
    { keys: ['Space'], does: 'Picks the item up, and drops it.' },
    { keys: ['Enter'], does: 'Picks the item up, and drops it.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves a held item. Left and Right in a row, all four in a grid.' },
    { keys: ['Home', 'End'], does: 'Moves a held item to the start or the end.' },
    { keys: ['Escape'], does: 'Puts a held item back.' },
  ],
  accessibility: {
    handled: [
      'Picking up, every move and the drop are read out with the position.',
      'Focus stays on the item that moved.',
      'SortableMenu moves items with single presses, for people who cannot drag.',
    ],
    yours: [
      'Give every item a `label`, and the list an `aria-label`.',
      'Keep a way without dragging, such as SortableMenu.',
    ],
  },
  usage: {
    use: ['A short list whose order the person decides, such as featured products or steps.'],
    avoid: ['A long list sorted by a rule. Sort it in the table instead.'],
  },
  related: ['kanban', 'transfer-list', 'table'],
});
