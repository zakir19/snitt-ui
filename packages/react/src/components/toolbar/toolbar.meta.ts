import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Toolbar',
  category: 'actions',
  summary: 'A strip of tools with one tab stop, moved through with the arrow keys.',
  aliases: ['FormattingBar', 'ToolStrip'],
  anatomy: `<Toolbar aria-label="Formatting">
  <ToolbarGroup aria-label="History">
    <ToolbarButton aria-label="Undo"><UndoIcon /></ToolbarButton>
  </ToolbarGroup>
  <ToolbarSeparator />
  <ToolbarButton>Share</ToolbarButton>
  <ToolbarLink href="/history">Saved 2 min ago</ToolbarLink>
  <ToolbarInput aria-label="Find in text" />
</Toolbar>`,
  parts: ['Toolbar', 'ToolbarGroup', 'ToolbarButton', 'ToolbarLink', 'ToolbarInput', 'ToolbarSeparator'],
  motion:
    'One plate follows the pointer from tool to tool.',
  examples: [
    { id: 'basic', title: 'Formatting a description' },
    {
      id: 'overflow',
      title: 'Room for less',
      description: 'On a narrow screen the less used tools move into a menu at the end of the bar.',
    },
    { id: 'vertical', title: 'Vertical' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves into the toolbar, to one tool, and out again.' },
    { keys: ['ArrowRight', 'ArrowLeft'], does: 'Moves between tools. Up and Down in a vertical toolbar.' },
    { keys: ['Enter', 'Space'], does: 'Uses the focused tool.' },
  ],
  accessibility: {
    handled: [
      'Disabled tools stay reachable with the arrow keys, so nobody misses that they exist.',
      'The hover plate is for the pointer only. Keyboard focus keeps its ring.',
      'When the tools do not fit, the bar scrolls sideways and keyboard focus scrolls with it.',
    ],
    yours: ['Name the toolbar and every group with `aria-label`, and name icon-only tools the same way.'],
  },
  usage: {
    use: ['Three or more controls that act on the same thing, such as an editor or a canvas.'],
    avoid: ['Moving between pages. Use Navigation menu or Tabs.', 'One or two actions. Plain buttons are clearer.'],
  },
  related: ['toggle-group', 'dropdown-menu', 'menubar'],
});
