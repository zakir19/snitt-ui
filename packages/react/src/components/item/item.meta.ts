import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Item',
  category: 'data',
  summary: 'Rows for settings, people and files, cut from one block.',
  aliases: ['ListItem', 'Row', 'SettingsRow', 'ResourceItem', 'List'],
  anatomy: `<ItemGroup>
  <Item>
    <ItemMedia />
    <ItemContent>
      <ItemTitle />
      <ItemDescription />
    </ItemContent>
    <ItemActions />
  </Item>
</ItemGroup>`,
  parts: ['Item', 'ItemGroup', 'ItemMedia', 'ItemContent', 'ItemTitle', 'ItemDescription', 'ItemActions'],
  motion:
    'The row you point at comes loose from the block. Rows that are added or removed make room for each other.',
  examples: [
    { id: 'settings', title: 'Settings' },
    { id: 'links', title: 'Rows that open', description: 'The row you point at comes loose from the block.' },
    { id: 'files', title: 'Add and remove', description: 'The other rows move to make room.' },
    { id: 'single', title: 'On its own' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves between rows that open, and between the controls in other rows.' },
    { keys: ['Enter'], does: 'Opens a row that is a link or a button.' },
  ],
  accessibility: {
    handled: [
      'A group is a real list, so screen readers say how many rows there are.',
      'When the row with focus is removed, focus moves to the row that takes its place.',
    ],
    yours: [
      'A row that is a link or button cannot hold other controls.',
      'Label a switch or checkbox in a row with the row’s title.',
    ],
  },
  usage: {
    use: ['A list of things that each have a name, a line about it and maybe an action.'],
    avoid: ['Data with several columns. Use Table.'],
  },
  related: ['card', 'avatar', 'description-list'],
});
