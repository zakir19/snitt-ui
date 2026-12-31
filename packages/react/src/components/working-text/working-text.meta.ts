import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Working text',
  category: 'ai',
  summary: 'A short status such as “Thinking” with a cut that travels through the words while the work starts.',
  aliases: ['Thinking indicator', 'Text loader', 'ShimmerText', 'Shimmer', 'Status text'],
  anatomy: `<WorkingText>Thinking</WorkingText>`,
  parts: ['WorkingText'],
  motion: 'A cut goes through the words and back. The letters part where it is and close behind it, three times at most. Each new step gets its own.',
  examples: [
    { id: 'basic', title: 'Thinking', description: 'Put a `status` region around it if nothing else announces the work.' },
    { id: 'steps', title: 'One step after another', description: 'A new text starts again. Set `active` to false when the work is done.' },
  ],
  accessibility: {
    handled: [
      'The words keep a readable contrast on both sides of the cut.',
      'The second copy is hidden from screen readers.',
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
