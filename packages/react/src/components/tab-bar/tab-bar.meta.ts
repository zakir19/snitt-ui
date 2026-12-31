import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Tab bar',
  category: 'navigation',
  summary: 'The bottom navigation of a phone app, where the chosen tab comes loose and takes its name with it.',
  aliases: ['Bottom navigation', 'Bottom tab bar', 'Dock'],
  anatomy: `<TabBar defaultValue="orders">
  <TabBarItem value="home" icon={<HouseIcon />}>Home</TabBarItem>
  <TabBarItem value="orders" icon={<InboxIcon />} badge={3}>Orders</TabBarItem>
  <TabBarItem value="profile" icon={<UserIcon />}>Profile</TabBarItem>
</TabBar>`,
  parts: ['TabBar', 'TabBarItem'],
  motion:
    'The tab you choose comes loose and takes its name with it, and the others make room.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Three to five places. It stays at the bottom and clears the home indicator.' },
    {
      id: 'links',
      title: 'With links',
      description: 'Give each tab an `href` or your router’s link, and derive `value` from the address.',
    },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the next tab.' },
    { keys: ['Enter'], does: 'Goes there. On the chosen tab it scrolls back to the top.' },
  ],
  accessibility: {
    handled: [
      'A navigation landmark of links or buttons, with `aria-current` on the chosen one.',
      'Every tab keeps its name, also while only the icon shows.',
      'A badge is read with the name of its tab.',
      'It sets the scroll padding, so focused content is never hidden behind it.',
      'Each tab is at least 44 pixels on a side.',
    ],
    yours: ['Keep names to one short word.', 'Give the icons `aria-hidden`.'],
  },
  usage: {
    use: ['The main places of an app used on a phone.'],
    avoid: ['More than five places. Use Sidebar.', 'Views of the same page. Use Tabs or Segmented control.'],
  },
  related: ['navbar', 'sidebar', 'tabs'],
});
