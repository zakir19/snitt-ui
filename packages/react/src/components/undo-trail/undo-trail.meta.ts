import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Undo trail',
  category: 'ai',
  summary: 'What an agent did, each step with its own way back. What was built on a step goes with it, and what is final says why.',
  aliases: ['ActionLog', 'ActionAudit', 'AgentHistory', 'Undo', 'Rollback', 'Checkpoints', 'Activity'],
  status: 'preview',
  anatomy: `<UndoTrail aria-label="What the agent did" entries={entries} onUndo={undo} onRedo={redo} />`,
  parts: ['UndoTrail'],
  motion: 'Point at “Take back” and every step that would go comes loose from the list. Press, and a line is drawn through them. A new step lands on top.',
  examples: [
    { id: 'basic', title: 'Steps that hang together', description: '`needs` says what a step was built on.' },
    { id: 'time', title: 'Only for a while', description: 'With `until` a step can be taken back for some time. `false` makes it final.' },
    { id: 'server', title: 'Waiting for the server', description: 'Return a promise from `onUndo`. When it fails, the step stays and says so.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Goes from button to button, and shows what would go along.' },
    { keys: ['Enter'], does: 'Takes the steps back, or puts them back.' },
  ],
  accessibility: {
    handled: [
      'Every button names all the steps it takes back.',
      'What was taken back is announced, has a line through it and says so in words.',
      'Focus stays on the button, which turns into the way to put it back.',
    ],
    yours: ['Name the list with `aria-label`.', 'Say in `reason` why a step is final and what can be done instead.'],
  },
  usage: {
    use: ['Anything an agent did on its own: published, sent, changed, moved.'],
    avoid: ['One thing a person just did. Use a Toast with an Undo button.', 'Events nobody can change. Use Timeline.'],
  },
  related: ['autonomy', 'approval', 'timeline'],
});
