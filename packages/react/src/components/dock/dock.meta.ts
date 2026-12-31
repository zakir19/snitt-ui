import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Dock',
  category: 'navigation',
  summary: 'A row of app icons that grow toward the pointer, with names, for switching between the parts of a workspace.',
  aliases: ['App dock', 'Launcher', 'Magnifying dock', 'Taskbar'],
  anatomy: `<Dock aria-label="Apps">
  <DockItem label="Orders" isActive isRunning>
    <InboxIcon />
  </DockItem>
  <DockSeparator />
  <DockItem label="Settings">
    <SettingsIcon />
  </DockItem>
</Dock>`,
  parts: ['Dock', 'DockItem', 'DockSeparator'],
  motion: 'Run the pointer along it and the icons grow toward it while the cuts between them open. The one you are on comes loose.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Apps with the current one in ink and a dot on those that are open. On touch the names are written on the icons.' },
    { id: 'links', title: 'Links', description: 'Give an item an `href`, or your router link with `render`.' },
    { id: 'still', title: 'Without growing', description: 'Set magnification to 1 for tools that are pressed all day.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves into the dock and out of it. The dock is one stop.' },
    { keys: ['ArrowRight'], does: 'Moves to the next item. ArrowLeft goes back.' },
    { keys: ['Enter'], does: 'Opens the item.' },
  ],
  accessibility: {
    handled: [
      'A toolbar with one tab stop. Every item is named by its label.',
      'The name shows on hover and keyboard focus, and is written on the item on touch screens.',
      'With reduced motion nothing grows.',
    ],
    yours: ['Name the dock with `aria-label`.', 'Keep it to about eight items, so each stays large enough to hit.'],
  },
  usage: {
    use: ['A workspace with a few apps or tools that people switch between often.'],
    avoid: ['The main navigation of a site with text. Use Navbar.', 'A phone app. Use Tab bar.'],
  },
  related: ['tab-bar', 'toolbar', 'sidebar'],
});
