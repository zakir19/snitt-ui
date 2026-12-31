import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Accordion',
  category: 'navigation',
  summary: 'A stack of headings that each open to show more.',
  aliases: ['Disclosure group', 'Expander', 'FAQ', 'Collapse'],
  anatomy: `<Accordion defaultValue={['shipping']}>
  <AccordionItem value="shipping">
    <AccordionTrigger>Shipping</AccordionTrigger>
    <AccordionContent />
  </AccordionItem>
</Accordion>`,
  parts: ['Accordion', 'AccordionItem', 'AccordionTrigger', 'AccordionContent'],
  motion:
    'The row you open comes loose from the block: it rounds off, the cuts around it widen, and its height springs open. The row that closes slides back in.',
  examples: [
    {
      id: 'basic',
      title: 'Questions and answers',
      description: 'One row is open at a time. The browser’s page search also finds words inside closed rows.',
    },
    { id: 'multiple', title: 'Several open', description: 'With `multiple` each row opens and closes by itself.' },
    { id: 'settings', title: 'Controls inside', description: 'Forms and nested accordions keep working inside a row.' },
    { id: 'controlled', title: 'Controlled' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the next heading, or into the open content.' },
    { keys: ['Enter', 'Space'], does: 'Opens or closes the focused row.' },
  ],
  accessibility: {
    handled: [
      'Each trigger sits in a heading and says whether its row is open.',
      'Closed content cannot be focused or read, but page search can still find it.',
      'The open row changes shape and turns its arrow, so it does not depend on colour.',
    ],
    yours: ['Set `headingLevel` so the headings fit the outline of the page.'],
  },
  usage: {
    use: ['Answers and settings that most people only need one or two of.'],
    avoid: ['Content everyone has to read. Put it on the page.', 'Views people switch between often. Use Tabs.'],
  },
  related: ['collapsible', 'tabs'],
});
