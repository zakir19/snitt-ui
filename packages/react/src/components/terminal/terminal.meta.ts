import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Terminal',
  category: 'ai',
  summary: 'The output of a command, with its colours, its state and a copy button.',
  aliases: ['Console', 'LogViewer', 'CommandOutput', 'Ansi'],
  status: 'preview',
  anatomy: `<Terminal title="pnpm build" output={output} running />`,
  parts: ['Terminal'],
  motion: 'When a command fails, its header breaks away from the output and says why. Scroll up and the view stays put, with a button that rises to take you back to the end.',
  examples: [
    { id: 'basic', title: 'A finished command' },
    { id: 'running', title: 'While it runs' },
    { id: 'failing', title: 'A run that fails', description: 'Pass `exitCode` when it ends. Anything but zero breaks the header away and says so.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the copy button, then to the output.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Scrolls the output.' },
    { keys: ['End'], does: 'Scrolls to the newest line and follows again.' },
  ],
  accessibility: {
    handled: [
      'The output is not read aloud line by line. Running and failing are said in words.',
      'Escape codes are read for colour and weight only and never become markup.',
    ],
  },
  related: ['tool-call', 'code-block'],
});
