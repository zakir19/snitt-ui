import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Decision deck',
  category: 'ai',
  summary: 'Questions from all your agents in one deck: throw a card to a side, press a key, and the next one is already there.',
  aliases: ['ApprovalQueue', 'ApprovalInbox', 'SwipeCards', 'CardStack', 'TriageQueue', 'HumanInTheLoop'],
  status: 'preview',
  anatomy: `<DecisionDeck aria-label="Waiting for you" items={questions} onDecide={respond} />`,
  parts: ['DecisionDeck'],
  motion: 'The card goes with your finger and the button on that side comes loose once it counts. Let go and it flies off, while the next one steps up. Take an answer back and its card returns from where it went.',
  examples: [
    { id: 'basic', title: 'Four agents, one deck' },
    { id: 'careful', title: 'Something that cannot be undone', description: 'With `careful` a card cannot be approved with a throw or a key. The button has to be held.' },
  ],
  keyboard: [
    { keys: ['ArrowRight'], does: 'Approves. The other way around in a right-to-left page.' },
    { keys: ['ArrowLeft'], does: 'Denies.' },
    { keys: ['ArrowDown'], does: 'Puts the card at the back of the deck.' },
    { keys: ['Backspace'], does: 'Takes the last answer back.' },
  ],
  accessibility: {
    handled: [
      'Everything a throw does has a button and a key.',
      'The answer and the next question are announced, and focus stays where it was.',
      'Keys do nothing while focus is on a control inside a card.',
    ],
    yours: ['Say in the title what will happen, and put what someone needs to know in `content`.'],
  },
  usage: {
    use: ['More than two or three open questions, from one agent or from many.'],
    avoid: ['One question in a conversation. Use Approval.', 'Decisions that have to be compared. Use Data grid with a selection.'],
  },
  related: ['approval', 'autonomy', 'undo-trail'],
});
