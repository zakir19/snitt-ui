import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Rating',
  category: 'forms',
  summary: 'Stars to give a score with, or to show one, with halves and any icon.',
  aliases: ['Stars', 'StarRating', 'Rate', 'Score'],
  anatomy: `<Rating aria-label="Rate your order" />`,
  parts: ['Rating'],
  motion: 'The stars fill as you point at them. Choose one and a wave runs up to it, and it jumps and lands.',
  examples: [
    { id: 'basic', title: 'Give a score', description: 'Choose the same star again to take the score away.' },
    { id: 'display', title: 'Show a score', description: 'With `readOnly` it is one picture with a name, and it shows any fraction.' },
    { id: 'halves', title: 'Half stars' },
    { id: 'icon', title: 'Another shape', description: 'Pass any icon that can be filled, and words that match it.' },
    { id: 'form', title: 'In a form', description: 'It submits its number under `name` and can be required.' },
    { id: 'sizes', title: 'Sizes and states' },
  ],
  keyboard: [
    { keys: ['ArrowRight'], does: 'Chooses one step more. ArrowDown does the same.' },
    { keys: ['ArrowLeft'], does: 'Chooses one step less. ArrowUp does the same.' },
    { keys: ['1'], does: 'A number chooses that many stars.' },
    { keys: ['Delete'], does: 'Takes the rating away. Backspace and 0 do the same.' },
    { keys: ['Space'], does: 'Chooses the focused star, or clears it when it is already chosen.' },
  ],
  accessibility: {
    handled: [
      'It is a radio group, and every option says its score, such as “3 of 5 stars”.',
      'The score shows as filled shapes against outlines, so it does not depend on colour.',
      'A read-only rating is one image with a name.',
    ],
    yours: ['Name it with a `FieldLabel` or `aria-label` that says what is being rated.'],
  },
  usage: {
    use: ['A score from one to a few, for a product, an order or a reply.'],
    avoid: ['Agree and disagree scales. Use a radio group with words.'],
  },
  related: ['radio-group', 'slider', 'field'],
});
