import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Choice card',
  category: 'forms',
  summary: 'Whole cards you pick from, such as plans or delivery options.',
  aliases: ['Radio card', 'Checkbox card', 'Selectable card', 'CardRadioGroup'],
  anatomy: `<ChoiceCardGroup aria-label="Delivery" defaultValue="home">
  <ChoiceCard value="home">
    <ChoiceCardTitle>Home delivery</ChoiceCardTitle>
    <ChoiceCardDescription>Friday, 79 kr</ChoiceCardDescription>
  </ChoiceCard>
</ChoiceCardGroup>`,
  parts: ['ChoiceCardGroup', 'ChoiceCard', 'ChoiceCardTitle', 'ChoiceCardDescription'],
  motion:
    'The front of the card you pick fills and its tick is drawn, while the whole card comes loose and rounds off. The ones above move up a little, the ones below move down.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'One answer. The cards act as radio buttons.' },
    { id: 'grid', title: 'Side by side', description: 'A grid that becomes one column on a phone.' },
    { id: 'multiple', title: 'Several', description: 'With `multiple` the cards act as checkboxes.' },
    { id: 'form', title: 'In a form' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves into a single choice group. With `multiple`, moves from card to card.' },
    { keys: ['ArrowDown'], does: 'Chooses the next card, for a single choice.' },
    { keys: ['ArrowUp'], does: 'Chooses the previous card, for a single choice.' },
    { keys: ['ArrowRight'], does: 'Chooses the next card, for a single choice. Mirrored right to left.' },
    { keys: ['ArrowLeft'], does: 'Chooses the previous card, for a single choice. Mirrored right to left.' },
    { keys: ['Space'], does: 'Chooses the card. With `multiple`, ticks or clears it.' },
  ],
  accessibility: {
    handled: [
      'Cards are real radio buttons or checkboxes, named by their title and described by their description.',
      'The chosen card has a ticked mark and a rounder shape, so it does not depend on colour.',
    ],
    yours: ['Name the group.', 'Put no links or buttons inside a card. The whole card is one control.'],
  },
  usage: {
    use: ['Two to six options that need a sentence or a price to compare.'],
    avoid: ['Short labels. Use Radio group or Checkbox.', 'Cards that open something. Use Card with a link.'],
  },
  related: ['radio-group', 'checkbox', 'card'],
});
