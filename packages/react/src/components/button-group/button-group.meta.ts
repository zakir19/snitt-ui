import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Button group',
  category: 'actions',
  summary: 'Buttons that belong together, cut from one block.',
  aliases: ['SplitButton', 'ButtonBar', 'Attached buttons', 'InputGroupButton'],
  anatomy: `<ButtonGroup aria-label="Order actions">
  <Button variant="secondary">Print</Button>
  <Button variant="secondary">Export</Button>
</ButtonGroup>`,
  parts: ['ButtonGroup', 'ButtonGroupText'],
  motion:
    'Press a part and the cuts beside it open. The part whose menu is open comes loose from the block, and its arrow turns over.',
  examples: [
    { id: 'basic', title: 'Actions on one thing' },
    { id: 'split', title: 'Split button', description: 'The main action, with the others behind the arrow. That part comes loose while its menu is open.' },
    { id: 'input', title: 'With a field' },
    { id: 'vertical', title: 'Vertical' },
    { id: 'nested', title: 'Groups of groups' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through the buttons one by one.' },
    { keys: ['Enter', 'Space'], does: 'Activates the focused button.' },
  ],
  accessibility: {
    handled: ['It is a group, so a screen reader can say where it starts and ends.'],
    yours: ['Name the group with `aria-label`, and give the arrow of a split button its own name.'],
  },
  usage: {
    use: ['A few actions on the same thing, or a button that belongs to a field.'],
    avoid: ['Choosing between options. Use Segmented control or Toggle group.', 'A row of unrelated buttons.'],
  },
  related: ['button', 'toggle-group', 'dropdown-menu', 'toolbar'],
});
