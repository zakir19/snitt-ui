import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Collapsible',
  category: 'layout',
  summary: 'One button that shows and hides a piece of content.',
  aliases: ['Disclosure', 'Show more', 'Spoiler', 'ShowHide'],
  anatomy: `<Collapsible>
  <CollapsibleTrigger render={<Button variant="secondary">Show more</Button>} />
  <CollapsibleContent />
</Collapsible>`,
  parts: ['Collapsible', 'CollapsibleTrigger', 'CollapsibleContent'],
  motion: 'The content slides down from under the edge above it as the space opens, and back up under it, a little faster.',
  examples: [
    { id: 'basic', title: 'The rest of a list' },
    {
      id: 'show-more',
      title: 'Show more text',
      description: 'The first lines stay in view and fade where the text is cut. Opening lifts the fade.',
    },
    { id: 'options', title: 'Extra options in a form', description: 'What people type stays while the part is closed.' },
  ],
  keyboard: [{ keys: ['Enter', 'Space'], does: 'Opens or closes the content.' }],
  accessibility: {
    handled: [
      'The button says whether the content is open.',
      'Closed content cannot be focused or read, but page search can still find it.',
    ],
    yours: ['Write the button text so it says what will appear.'],
  },
  usage: {
    use: ['Details that most people can do without, under one button.'],
    avoid: ['Several sections with headings. Use Accordion.'],
  },
  related: ['accordion'],
});
