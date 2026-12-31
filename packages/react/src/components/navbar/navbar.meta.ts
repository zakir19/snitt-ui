import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Navbar',
  category: 'navigation',
  summary: 'The bar at the top of a site, which comes loose from the page once you scroll.',
  aliases: ['Header', 'Top bar', 'App bar', 'Sticky header'],
  anatomy: `<Navbar>
  <NavbarBrand href="/">Nordlund & Co</NavbarBrand>
  <NavbarContent>
    <NavbarItem href="/jackets" isActive>Jackets</NavbarItem>
  </NavbarContent>
  <NavbarActions>
    <Button size="sm">Cart</Button>
    <NavbarMenuToggle />
  </NavbarActions>
  <NavbarMenu>
    <NavbarItem href="/jackets" isActive>Jackets</NavbarItem>
  </NavbarMenu>
</Navbar>`,
  parts: ['Navbar', 'NavbarBrand', 'NavbarContent', 'NavbarItem', 'NavbarActions', 'NavbarMenuToggle', 'NavbarMenu'],
  motion:
    'It lies flat on the page until you scroll, then comes loose from it. It can slide away on the way down, and comes back on the way up.',
  examples: [
    {
      id: 'basic',
      title: 'Basic',
      description: 'Scroll to see it come loose from the page. On a phone the links move into a menu.',
    },
    {
      id: 'hide-on-scroll',
      title: 'Hide on scroll',
      description: 'For long reading. It leaves while you scroll down and returns as soon as you scroll up.',
    },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through the links and buttons.' },
    { keys: ['Enter'], does: 'Follows a link, or opens the phone menu.' },
    { keys: ['Escape'], does: 'Closes the phone menu and returns to its button.' },
  ],
  accessibility: {
    handled: [
      'A header with a navigation landmark, and `aria-current` on the page you are on.',
      'The phone menu is a plain disclosure of links, not an application menu.',
      'It sets the scroll padding, so focused content is never hidden under it.',
      'A hidden bar comes back as soon as something in it takes focus.',
    ],
    yours: ['Repeat the links of `NavbarContent` in `NavbarMenu`.', 'Add a link that skips to the main content.'],
  },
  usage: {
    use: ['A website or a shop with a handful of sections.'],
    avoid: ['An app with many destinations. Use Sidebar.', 'Menus with panels of links. Use Navigation menu.'],
  },
  related: ['sidebar', 'tab-bar', 'navigation-menu'],
});
