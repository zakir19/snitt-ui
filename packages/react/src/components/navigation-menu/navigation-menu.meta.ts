import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Navigation menu',
  category: 'navigation',
  summary: 'The links of a website, with panels for the sections that need more room.',
  aliases: ['MegaMenu', 'SiteNav', 'HeaderMenu'],
  anatomy: `<NavigationMenu aria-label="Main">
  <NavigationMenuList>
    <NavigationMenuItem>
      <NavigationMenuTrigger>Shop</NavigationMenuTrigger>
      <NavigationMenuContent>
        <NavigationMenuLink href="/jackets">Jackets</NavigationMenuLink>
      </NavigationMenuContent>
    </NavigationMenuItem>
    <NavigationMenuItem>
      <NavigationMenuLink href="/repairs">Repairs</NavigationMenuLink>
    </NavigationMenuItem>
  </NavigationMenuList>
</NavigationMenu>`,
  parts: [
    'NavigationMenu',
    'NavigationMenuList',
    'NavigationMenuItem',
    'NavigationMenuTrigger',
    'NavigationMenuContent',
    'NavigationMenuLink',
  ],
  motion:
    'One panel changes shape from section to section, and what is in it slides the way you went.',
  examples: [
    { id: 'basic', title: 'A shop header', description: 'One panel changes shape from section to section.' },
    { id: 'featured', title: 'A featured link', description: 'A panel is ordinary markup, so give one link more room.' },
    { id: 'links', title: 'Links and the current page' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through the section names, links and the open panel in reading order.' },
    { keys: ['Enter', 'Space'], does: 'Opens or closes a section.' },
    { keys: ['ArrowDown'], does: 'Opens the section and moves into its panel.' },
    { keys: ['ArrowRight', 'ArrowLeft'], does: 'Moves between sections and links in the bar.' },
    { keys: ['Escape'], does: 'Closes the panel and returns to the section name.' },
  ],
  accessibility: {
    handled: [
      'It is a nav landmark with lists and links, not an application menu, so screen readers list the links.',
      'Section names say whether they are open. Pointing is never the only way in.',
    ],
    yours: [
      'Name it with `aria-label`, and set `active` on the link to the current page.',
      'With more than a handful of sections on a phone, put the links in a drawer instead.',
    ],
  },
  usage: {
    use: ['The header of a website or a web shop.'],
    avoid: ['Application commands. Use Menubar.', 'A list of actions. Use Dropdown menu.'],
  },
  related: ['navbar', 'menubar', 'drawer'],
});
