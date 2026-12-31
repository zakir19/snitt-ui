import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Sidebar',
  category: 'navigation',
  summary: 'The main navigation of an app, in a column that folds down to its icons and turns into a drawer on a phone.',
  aliases: ['Side nav', 'Navigation rail', 'App shell', 'Sheet navigation'],
  anatomy: `<SidebarProvider>
  <Sidebar>
    <SidebarHeader />
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Shop</SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton isActive><InboxIcon /> Orders</SidebarMenuButton>
            <SidebarMenuBadge>12</SidebarMenuBadge>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuSubTrigger><ShirtIcon /> Products</SidebarMenuSubTrigger>
            <SidebarMenuSub>
              <SidebarMenuSubItem>
                <SidebarMenuSubButton href="/jackets">Jackets</SidebarMenuSubButton>
              </SidebarMenuSubItem>
            </SidebarMenuSub>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>
    <SidebarFooter />
  </Sidebar>
  <SidebarInset>
    <SidebarTrigger />
  </SidebarInset>
</SidebarProvider>`,
  parts: [
    'SidebarProvider',
    'Sidebar',
    'SidebarTrigger',
    'SidebarInset',
    'SidebarHeader',
    'SidebarContent',
    'SidebarFooter',
    'SidebarGroup',
    'SidebarGroupLabel',
    'SidebarMenu',
    'SidebarMenuItem',
    'SidebarMenuButton',
    'SidebarMenuBadge',
    'SidebarMenuSubTrigger',
    'SidebarMenuSub',
    'SidebarMenuSubItem',
    'SidebarMenuSubButton',
  ],
  motion:
    'Fold it and the names leave first while the icons stay where they are. The filled piece slides to the page you open.',
  examples: [
    {
      id: 'basic',
      title: 'Basic',
      description: 'On a wide screen it folds to a rail of icons. On a phone it is a drawer that closes when you choose a page.',
    },
    {
      id: 'rail',
      title: 'Starts folded',
      description: 'The rail names each icon in a tooltip. Read the choice from a cookie so the server draws it right.',
    },
    {
      id: 'end',
      title: 'On the far side',
      description: 'A panel at the end of the page that leaves entirely. Put it after the inset.',
    },
  ],
  keyboard: [
    { keys: ['mod', 'B'], does: 'Opens or closes the sidebar, without animation.' },
    { keys: ['Tab'], does: 'Moves through the entries.' },
    { keys: ['Enter'], does: 'Follows an entry, or folds its list open or shut.' },
    { keys: ['Escape'], does: 'Closes the drawer on a phone.' },
  ],
  accessibility: {
    handled: [
      'The content is a navigation landmark, and the page you are on has `aria-current`.',
      'On the rail every entry keeps its name and shows it on hover and focus.',
      'On a phone it is a dialog: focus moves in, stays in, and returns to where it was.',
      'Folded off the screen, nothing in it can be focused.',
    ],
    yours: [
      'Give every entry an icon if the sidebar can fold to a rail.',
      'Keep a `SidebarTrigger` outside the sidebar, so a phone has a way in.',
      'Open the list that holds the current page with `defaultOpen`.',
    ],
  },
  usage: {
    use: ['An app with more destinations than fit in a bar, that people move between all day.'],
    avoid: ['A website with a handful of pages. Use Navbar.', 'A phone app with up to five places. Use Tab bar.'],
  },
  related: ['navbar', 'tab-bar', 'drawer'],
});
