import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'App shell',
  category: 'layout',
  summary: 'The frame of an app: header, sidebar, page, details column and footer, cut from one block, each scrolling on its own.',
  aliases: ['Dashboard layout', 'Application layout', 'Admin layout', 'Holy grail layout'],
  anatomy: `<AppShell>
  <AppShellHeader>
    <AppShellTrigger />
    <AppShellTrigger panel="aside" />
  </AppShellHeader>
  <AppShellSidebar />
  <AppShellMain />
  <AppShellAside />
  <AppShellFooter />
</AppShell>`,
  parts: ['AppShell', 'AppShellHeader', 'AppShellSidebar', 'AppShellMain', 'AppShellAside', 'AppShellFooter', 'AppShellTrigger'],
  motion: 'Press a panel button and the cut beside it opens. The panel then parts from the page while what is in it stands still.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Every region, with the parts of Sidebar in the first column. On a phone the columns are drawers.' },
    { id: 'plain', title: 'Two pieces', description: 'Leave out what you do not need. The page takes the room.' },
    { id: 'details-on-demand', title: 'Details on demand', description: 'Control the far column to open it for whatever was picked.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'The first press shows a link that skips to the page.' },
    { keys: ['mod', 'B'], does: 'Opens or closes the sidebar, without animation.' },
    { keys: ['Escape'], does: 'Closes a drawer on a small screen.' },
  ],
  accessibility: {
    handled: [
      'A skip link, and `header`, `main`, `aside` and `footer` landmarks.',
      'A closed column takes no focus, and focus inside it goes to its button.',
      'On small screens a column is a dialog: focus moves in and comes back.',
    ],
    yours: ['Put links in a `nav` with a name. `SidebarContent` already is one.', 'Give each column a button that opens it, or a phone cannot reach it.'],
  },
  usage: {
    use: ['An app that fills the window, with navigation that stays while the page changes.'],
    avoid: ['A website that scrolls as one page. Use Navbar.', 'Columns people resize. Use Resizable inside AppShellMain.'],
  },
  related: ['sidebar', 'navbar', 'resizable', 'drawer'],
});
