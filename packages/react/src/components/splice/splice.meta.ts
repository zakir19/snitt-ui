import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Splice',
  category: 'ai',
  summary: 'Two or three answers cut into pieces. Take the best of each, and they join into one answer.',
  aliases: ['CompareResponses', 'ModelComparison', 'ResponseMerge', 'AnswerMixer', 'SideBySide', 'BestOf'],
  status: 'preview',
  anatomy: `<Splice answers={answers} value={value} onValueChange={setValue}>
  <CopyButton value={spliceText(answers, value)}>Copy</CopyButton>
</Splice>`,
  parts: ['Splice'],
  motion: 'A piece you take slides out of its answer into yours and leaves a hole in its shape. Give it back, and it slides home.',
  examples: [
    { id: 'parts', title: 'One of each part', description: 'With `part`, taking another greeting replaces the one you had.' },
    { id: 'free', title: 'Any piece, any order', description: 'Without `part`, pieces join in the order you take them.' },
  ],
  keyboard: [
    { keys: ['Enter', 'Space'], does: 'Takes the focused piece, or gives it back.' },
    { keys: ['Space'], does: 'On a grip, picks the piece up. The arrow keys move it, Space drops it and Escape cancels.' },
  ],
  accessibility: {
    handled: [
      'Pieces are buttons that say whether they are taken, and taken ones have a tick and an edge.',
      'Your answer can be put in order with the keyboard.',
      'What was taken, and from which answer, is announced.',
    ],
    yours: ['Cut the answers where a person would: a paragraph or a point, not a line.'],
  },
  usage: {
    use: ['Two models or two attempts, where each got something right.'],
    avoid: ['Choosing one answer as a whole. Use Choice card.', 'Versions of one text. Use Rewrite.'],
  },
  related: ['rewrite', 'sortable', 'choice-card'],
});
