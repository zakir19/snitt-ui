import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Floating panel',
  category: 'overlays',
  summary: 'A small window you can drag, resize, minimise and dock at an edge while you keep working in the page.',
  aliases: ['Window', 'Floating window', 'Inspector', 'Picture in picture panel'],
  anatomy: `<FloatingPanel>
  <FloatingPanelTrigger />
  <FloatingPanelContent>
    <FloatingPanelHeader>
      <FloatingPanelTitle />
      <FloatingPanelArrange />
      <FloatingPanelMinimize />
      <FloatingPanelClose />
    </FloatingPanelHeader>
    <FloatingPanelBody />
  </FloatingPanelContent>
</FloatingPanel>`,
  parts: [
    'FloatingPanel',
    'FloatingPanelTrigger',
    'FloatingPanelContent',
    'FloatingPanelHeader',
    'FloatingPanelTitle',
    'FloatingPanelArrange',
    'FloatingPanelMinimize',
    'FloatingPanelClose',
    'FloatingPanelBody',
  ],
  motion:
    'Throw it and it carries on, then comes to rest. Push it against an edge and a slot shows where it will sit flush, with square corners on that side.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Opens in the far corner of the window. On a phone it is a sheet at the bottom.' },
    { id: 'remembered', title: 'Remembers its place', description: 'Give it a storage key and it comes back where it was left.' },
    { id: 'docked', title: 'Controlled and docked', description: 'Hold the layout yourself to start it docked or to save it on a server.' },
  ],
  keyboard: [
    { keys: ['ArrowRight'], does: 'On the move grip, moves the panel. The other arrows do the same. Against an edge, one more press docks it.' },
    { keys: ['Shift', 'ArrowRight'], does: 'Moves or resizes in longer steps.' },
    { keys: ['ArrowDown'], does: 'On the resize grip, makes the panel taller. The other arrows move that corner too.' },
    { keys: ['Escape'], does: 'Closes the panel while you are in it, or gives up a drag.' },
  ],
  accessibility: {
    handled: [
      'A dialog that is not modal: the page stays usable and focus returns to the trigger when it closes.',
      'Everything a drag does also works from the arrange menu or with arrow keys.',
      'Docking is announced to screen readers.',
      'The panel cannot be moved off the screen, also when the window shrinks.',
    ],
    yours: ['Always include a title, so the panel has a name.', 'Do not cover something people need with a panel that opens on its own.'],
  },
  usage: {
    use: ['Notes, a preview or a tool that people consult while working in the page.'],
    avoid: ['A task that must be finished first. Use Dialog.', 'Details beside a list that always fits. Use Resizable or App shell.'],
  },
  related: ['dialog', 'drawer', 'popover', 'app-shell'],
});
