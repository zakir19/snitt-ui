import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Diff view',
  category: 'ai',
  summary: 'Shows what changed between two texts or in a patch, and lets someone accept or reject each change.',
  aliases: ['Diff', 'CodeDiff', 'DiffViewer', 'ReviewChanges'],
  status: 'preview',
  anatomy: `<DiffView filename="shipping.ts" original={before} modified={after} reviewable />`,
  parts: ['DiffView'],
  motion:
    'An open change stands loose from the file. Accept or reject it and the losing lines fold away while the piece closes back in.',
  examples: [
    { id: 'basic', title: 'Two texts' },
    {
      id: 'review',
      title: 'Accept or reject',
      description: 'With `reviewable` each change is decided on its own. `applyDecisions` gives the resulting text.',
    },
    { id: 'split', title: 'Side by side', description: 'A narrow box shows one column whatever the setting.' },
    { id: 'patch', title: 'From a patch', description: 'A unified diff, as `git diff` or a model writes it.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through the header, the code and the buttons of each change.' },
    { keys: ['Enter', 'Space'], does: 'Presses the focused button. After a decision, focus moves to Undo.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'With `wrap` off, scrolls long lines when the code has focus.' },
  ],
  accessibility: {
    handled: [
      'Added and removed lines have a sign and a spoken word, not only a colour.',
      'Every change is a named group, and each decision is announced.',
      'Focus moves to Undo after a decision and back to Accept after undoing.',
    ],
    yours: ['Give a `filename`, or say nearby what is being compared.'],
  },
  usage: {
    use: ['An agent proposes an edit and a person decides.', 'Showing what a save will change.'],
    avoid: ['Showing code that did not change. Use Code block.'],
  },
  related: ['code-block', 'approval', 'artifact'],
});
