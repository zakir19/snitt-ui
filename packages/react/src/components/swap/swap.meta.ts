import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Swap',
  category: 'motion',
  summary: 'Exchanges a label, an icon or a number for another with a short roll.',
  aliases: ['TextMorph', 'AnimatedText', 'IconSwap', 'Transition', 'AnimatePresence'],
  anatomy: `<Swap value={status}>{label}</Swap>`,
  parts: ['Swap'],
  motion:
    'The old label rolls out and the new one rolls in, in the direction you give. Change again halfway and the newest one rolls in at once.',
  examples: [
    { id: 'basic', title: 'A changing label', description: 'The box follows the width of the new text, so nothing next to it jumps.' },
    { id: 'icon', title: 'A changing icon', description: 'Use the `pop` effect for icons.' },
  ],
  accessibility: {
    handled: ['The leaving copy is hidden from assistive technology.', 'With reduced motion it cross-fades.'],
    yours: ['A changed label is not announced by itself. Use a status region when people need to hear it.'],
  },
  related: ['number-ticker', 'status-icon', 'copy-button'],
});
