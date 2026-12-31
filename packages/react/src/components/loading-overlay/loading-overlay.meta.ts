import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Loading overlay',
  category: 'feedback',
  summary: 'Covers a card, table or form while it refreshes, without changing its size.',
  aliases: ['BusyOverlay', 'Spin', 'Blocker'],
  anatomy: `<LoadingOverlay loading={loading} label="Updating orders">
  <Table />
</LoadingOverlay>`,
  parts: ['LoadingOverlay'],
  motion:
    'The content steps back and a loose piece with the message steps forward. If it is quick, you never see it.',
  examples: [
    { id: 'basic', title: 'Refreshing a list', description: 'Nothing shows if the refresh is quick.' },
    { id: 'form', title: 'Saving a form', description: 'Focus is kept and given back when the form is free again.' },
  ],
  accessibility: {
    handled: [
      'What is underneath cannot be clicked or tabbed into, and focus is returned afterwards.',
      'The label is read out when the overlay appears, and the region is marked busy.',
    ],
    yours: ['Say what is loading in `label`.'],
  },
  usage: {
    use: ['Content that is already there is being replaced or saved.'],
    avoid: ['A first load. Use a skeleton.', 'One button’s action. Use the button’s `loading`.'],
  },
  related: ['skeleton', 'spinner', 'progress'],
});
