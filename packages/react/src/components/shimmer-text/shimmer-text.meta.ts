import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Shimmer text',
  category: 'ai',
  summary: 'A short status such as “Thinking” with a band of stronger ink that passes over it while the work starts.',
  aliases: ['Shimmer', 'Shiny text', 'Thinking indicator', 'Text loader'],
  anatomy: `<ShimmerText>Thinking</ShimmerText>`,
  parts: ['ShimmerText'],
  motion: 'A crisp band of full strength ink crosses the words, three times at most. Each new step gets its own.',
  examples: [
    { id: 'basic', title: 'Thinking', description: 'Put a `status` region around it if nothing else announces the work.' },
    { id: 'steps', title: 'One step after another', description: 'A new text starts the passes again. Set `active` to false when the work is done.' },
  ],
  accessibility: {
    handled: [
      'The words keep a readable contrast while the light passes.',
      'The moving copy is hidden from screen readers.',
      'With reduced motion or forced colours on, it is plain text.',
      'It stops by itself after three passes.',
    ],
    yours: ['Announce the status, for example with a `status` region around it.'],
  },
  usage: {
    use: ['One short line that says what an assistant is doing.'],
    avoid: ['Headlines and body text.', 'Waits you can measure. Use Progress.'],
  },
  related: ['spinner', 'reasoning', 'tool-call'],
});
