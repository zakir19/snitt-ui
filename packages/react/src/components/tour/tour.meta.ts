import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Tour',
  category: 'overlays',
  summary: 'Walks someone through a page, pointing at one element at a time.',
  aliases: ['Onboarding', 'Coachmark', 'Walkthrough', 'Spotlight', 'ProductTour', 'Joyride'],
  anatomy: `<Tour
  steps={[
    { target: '#new-order', title: 'Start an order', description: 'Orders you add show up in the list.' },
  ]}
>
  <TourTrigger render={<Button>Show me around</Button>} />
</Tour>`,
  parts: ['Tour', 'TourTrigger'],
  motion:
    'The page dims and a hole closes in on the first thing to look at. Press Next and the hole travels and changes size to fit the next one, with the card close behind.',
  examples: [
    { id: 'basic', title: 'A short tour', description: 'Point at the things with selectors or refs.' },
    {
      id: 'welcome',
      title: 'With a welcome step',
      description: 'A step without a target sits in the middle of the screen.',
    },
    {
      id: 'controlled',
      title: 'Controlled',
      description: 'Hold `open` to run it on a first visit and remember that it was seen.',
    },
  ],
  keyboard: [
    { keys: ['ArrowRight'], does: 'Goes to the next step. Left arrow in right-to-left.' },
    { keys: ['ArrowLeft'], does: 'Goes back a step. Right arrow in right-to-left.' },
    { keys: ['Escape'], does: 'Closes the tour.' },
    { keys: ['Tab'], does: 'Moves between the buttons of the card.' },
    { keys: ['Enter'], does: 'Presses the focused button.' },
  ],
  accessibility: {
    handled: [
      'The card is a dialog named by the step’s title. Focus starts on Next and returns to where it was when the tour closes.',
      'Each new step is announced with its number, title and text.',
      'A press on the dimmed page does nothing, so the tour is not lost by accident.',
      'With reduced motion the hole jumps to its place.',
    ],
    yours: [
      'Write each step so it makes sense without seeing what it points at.',
      'Start it from a button, or only once on a first visit.',
    ],
  },
  usage: {
    use: ['Showing a new or changed screen to someone, in three to six short steps.'],
    avoid: ['Explaining one control. Use Toggletip or a hint under the field.'],
  },
  related: ['popover', 'toggletip', 'dialog'],
});
