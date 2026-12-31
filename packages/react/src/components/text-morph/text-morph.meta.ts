import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Text morph',
  category: 'motion',
  summary: 'Turns one short label into another by moving the letters they share.',
  aliases: ['MorphingText', 'AnimatedLabel', 'TextTransition'],
  anatomy: `<TextMorph>{saved ? 'Saved' : 'Save'}</TextMorph>`,
  parts: ['TextMorph'],
  motion:
    'Letters that both words share slide to their new place. The rest fade.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Best when the two texts have letters in common, such as “Follow” and “Following”.' },
  ],
  accessibility: {
    handled: [
      'Screen readers get the whole word, never loose letters.',
      'Scripts whose letters join, such as Arabic and Hindi, change as whole words.',
    ],
  },
  usage: { avoid: ['Sentences. Use Swap, which exchanges them in one piece.'] },
  related: ['swap', 'number-ticker', 'button'],
});
