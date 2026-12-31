import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Kanban',
  category: 'collections',
  summary: 'Columns of cards that people move from one stage to the next.',
  aliases: ['Board', 'TaskBoard', 'Swimlanes'],
  anatomy: `<Kanban aria-label="Shop tasks" onReorder={setOrder}>
  <KanbanColumn value="todo" label="To do" limit={5}>
    <KanbanColumnHeader />
    <KanbanCards>
      <KanbanCard value="zip" label="Replace the zip">
        Replace the zip
        <KanbanMenu />
      </KanbanCard>
    </KanbanCards>
  </KanbanColumn>
</Kanban>`,
  parts: ['Kanban', 'KanbanColumn', 'KanbanColumnHeader', 'KanbanCards', 'KanbanCard', 'KanbanMenu'],
  motion:
    'The card you pick up lifts, the column under it opens a slot, and the counts roll when it lands. From the menu, a card flies to its new column.',
  examples: [
    { id: 'basic', title: 'A task board', description: 'With a limit on work in progress.' },
    { id: 'columns', title: 'Columns that move too', description: 'With `onColumnReorder` each column gets a grip.' },
    { id: 'add-cards', title: 'Adding and removing' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the next card or button.' },
    { keys: ['Space'], does: 'Picks a card up, and drops it.' },
    { keys: ['Enter'], does: 'Picks a card up, and drops it.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves a held card within its column.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Moves a held card to the column beside it, or a held column.' },
    { keys: ['Home', 'End'], does: 'Moves a held card to the top or bottom of its column.' },
    { keys: ['Escape'], does: 'Puts it back.' },
  ],
  accessibility: {
    handled: [
      'Picking up, every move and the drop are read out with the column and position.',
      'KanbanMenu moves cards with single presses, for people who cannot drag.',
      'A full column refuses cards, says so in its count and steps back while you drag.',
    ],
    yours: ['Name the board with `aria-label` and give every card a `label`.', 'Give cards a KanbanMenu.'],
  },
  usage: {
    use: ['Work that goes through stages, where people decide the order.'],
    avoid: ['Records with many fields. Use a data grid.'],
  },
  related: ['sortable', 'data-grid', 'timeline'],
});
