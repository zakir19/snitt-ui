import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Tabs',
  category: 'navigation',
  summary: 'Switches between views of the same thing, one at a time.',
  aliases: ['TabList', 'TabBar', 'SegmentedTabs', 'Tab panel'],
  anatomy: `<Tabs defaultValue="orders">
  <TabsList aria-label="Customer">
    <TabsTrigger value="orders">
      Orders <TabsCount>3</TabsCount>
    </TabsTrigger>
    <TabsTrigger value="notes">Notes</TabsTrigger>
  </TabsList>
  <TabsContent value="orders" />
  <TabsContent value="notes" />
</Tabs>`,
  parts: ['Tabs', 'TabsList', 'TabsTrigger', 'TabsCount', 'TabsContent'],
  motion:
    'The filled piece slides under the names and turns the letters it covers. The panel comes in from the side you went to.',
  examples: [
    { id: 'basic', title: 'Views of one record' },
    {
      id: 'line',
      title: 'Line, with icons and counts',
      description: 'The line style is quieter. Use it when the tabs sit at the top of a page or a card.',
    },
    {
      id: 'auto-height',
      title: 'A card that follows its content',
      description: 'Wrap the panels in `AutoHeight` so the card grows and shrinks with the panel instead of jumping.',
    },
    { id: 'vertical', title: 'Vertical' },
    { id: 'overflow', title: 'More tabs than room', description: 'The list scrolls and keeps the chosen tab in view.' },
    {
      id: 'links',
      title: 'Tabs that are links',
      description:
        'Give a trigger your router’s link with `render`, keep `value` in step with the address, and turn `activateOnFocus` off.',
    },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the chosen tab, then on to the panel.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Moves to the next tab and chooses it. Up and Down when vertical.' },
    { keys: ['Home', 'End'], does: 'Moves to the first or last tab.' },
    { keys: ['Enter', 'Space'], does: 'Chooses the focused tab when `activateOnFocus` is off.' },
  ],
  accessibility: {
    handled: [
      'Tabs, their list and their panels carry the right roles and point at each other.',
      'The chosen tab changes shape or gets a bar, so it does not depend on colour.',
      'The list follows the reading direction.',
    ],
    yours: [
      'Name the list with `aria-label`.',
      'For separate pages with their own addresses, plain links are usually better than tabs.',
      'The ink piece draws a second, hidden copy of each trigger. Do not put an `id` inside one.',
    ],
  },
  usage: {
    use: ['A few views of the same record or the same place.'],
    avoid: [
      'Steps that have to be taken in order. Use Stepper.',
      'Picking a value in a form. Use Segmented control or Radio group.',
    ],
  },
  related: ['toggle-group', 'accordion', 'auto-height', 'stepper'],
});
