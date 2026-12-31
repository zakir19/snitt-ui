import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Dry run',
  category: 'ai',
  summary: 'What an agent is about to change, before it does: look at now and after, take out what should stay, then let it go.',
  aliases: ['ChangePreview', 'ImpactPreview', 'IntentPreview', 'BulkEditPreview', 'BeforeAfter', 'BlastRadius'],
  status: 'preview',
  anatomy: `<DryRun title="New prices" changes={changes} format={kronor} onApply={save} />`,
  parts: ['DryRun'],
  motion: 'Switch between now and after, and every value rolls to the other one at once. Take a row out, and only its value rolls back.',
  examples: [
    { id: 'prices', title: 'New prices', description: 'A change with a `flag` comes first, with the reason to look at it.' },
    { id: 'words', title: 'Values that are words' },
  ],
  keyboard: [
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Switches between now and after.' },
    { keys: ['Space'], does: 'Takes the focused row out, or puts it back in.' },
  ],
  accessibility: {
    handled: [
      'Each row says both values to a screen reader, whichever is shown.',
      'The button always says how many things it changes.',
      'When it is done, the result is announced and focus moves to it.',
    ],
    yours: ['Flag what is out of the ordinary, and say why in words.'],
  },
  usage: {
    use: ['An agent that changes many things at once: prices, stock, customers, settings.'],
    avoid: ['One action. Use Approval.', 'Changes in code. Use Diff view.'],
  },
  related: ['approval', 'undo-trail', 'diff-view'],
});
