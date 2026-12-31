import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Radio group',
  category: 'forms',
  summary: 'One answer out of a few, with every option in view.',
  aliases: ['Radio', 'Radio button', 'RadioGroup'],
  anatomy: `<RadioGroup aria-label="Delivery" defaultValue="home">
  <Field orientation="inline">
    <RadioGroupItem value="home" />
    <FieldLabel>Home delivery</FieldLabel>
  </Field>
</RadioGroup>`,
  parts: ['RadioGroup', 'RadioGroupItem'],
  motion:
    'The dot is passed along: it leaves one option on the side of the next and arrives from there.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Put each option in an inline `Field`.' },
    { id: 'descriptions', title: 'With descriptions' },
    { id: 'horizontal', title: 'In a row', description: 'For short answers.' },
    { id: 'states', title: 'States' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves into the group, to the chosen option.' },
    { keys: ['ArrowDown'], does: 'Chooses the next option.' },
    { keys: ['ArrowUp'], does: 'Chooses the previous option.' },
    { keys: ['ArrowRight'], does: 'Chooses the next option. Mirrored right to left.' },
    { keys: ['ArrowLeft'], does: 'Chooses the previous option. Mirrored right to left.' },
    { keys: ['Space'], does: 'Chooses the focused option.' },
  ],
  accessibility: {
    handled: ['The group is one tab stop.', 'The chosen option has a filled circle with a dot, so it does not depend on colour.'],
    yours: ['Name the group, with a `FieldLegend` or `aria-label`.', 'Choose a default when one answer is safe for most people.'],
  },
  usage: { avoid: ['More than about six options. Use Select.', 'Options that need a price or a longer text. Use Choice card.'] },
  related: ['checkbox', 'choice-card', 'select', 'field'],
});
