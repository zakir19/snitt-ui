import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Rewrite',
  category: 'ai',
  summary: 'Shows what an AI changed in a text by moving the words: what stays travels, what goes drops out, what is new lands.',
  aliases: ['TextDiff', 'ProseDiff', 'Versions', 'BeforeAfter', 'MorphingText', 'Regenerate'],
  status: 'preview',
  anatomy: `<Rewrite versions={versions}>
  <RewriteText marks />
  <RewriteVersions />
  <RewriteCompare />
</Rewrite>`,
  parts: ['Rewrite', 'RewriteText', 'RewriteVersions', 'RewriteCompare'],
  motion: 'The words a new version keeps travel to where they stand now, also when two sentences change places. Hold the button and they all go back.',
  examples: [
    { id: 'versions', title: 'Versions of a text' },
    { id: 'plain', title: 'Text on its own', description: 'Without `Rewrite` around it, `RewriteText` moves whenever its text changes.' },
  ],
  keyboard: [
    { keys: ['Space'], does: 'Shows the version before while it is held. A short press keeps it up.' },
    { keys: ['Enter'], does: 'Same as Space.' },
  ],
  accessibility: {
    handled: [
      'At rest it is one ordinary paragraph, so it reads, selects and copies as text.',
      'New words are marked as insertions and have a line under them, not only a colour.',
      'With reduced motion the versions fade.',
    ],
  },
  usage: {
    use: ['Text a model wrote again: an email, a product description, a summary.'],
    avoid: ['Code. Use Diff view.', 'Two or three words in a button. Use Text morph.'],
  },
  related: ['tone-pad', 'diff-view', 'text-morph'],
});
