import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Code block',
  category: 'ai',
  summary: 'Code with a file name, copy, line marks, folding and tabs. You bring the highlighter.',
  aliases: ['CodeSnippet', 'Snippet', 'CodeViewer', 'Pre', 'PackageManagerTabs'],
  status: 'preview',
  anatomy: `<CodeBlock code={source} language="ts" filename="stock.ts" showLineNumbers />`,
  parts: ['CodeBlock', 'CodeBlockTabs'],
  motion: 'Copy turns into a tick. A long file unrolls when you ask for all of it, and the mark slides to the tab you pick.',
  examples: [
    { id: 'basic', title: 'A file', description: 'With a name, line numbers and marked lines.' },
    { id: 'tabs', title: 'Package managers', description: 'One command for each.' },
    { id: 'diff', title: 'A change', description: 'Added and removed lines are marked with a sign as well as a colour.' },
    { id: 'long', title: 'A long file', description: 'Folded after a few lines.' },
    {
      id: 'highlighted',
      title: 'With a highlighter',
      description:
        'Pass `lines` made on the server, or a `highlight` function. With Shiki, use `createCssVariablesTheme` and map each colour variable to a kind, as here, so the colours follow your theme.',
    },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the copy button, the code and the fold button.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'In the code, scrolls sideways. In the tabs, picks the next one.' },
    { keys: ['Enter'], does: 'Copies, or shows the rest of the file.' },
  ],
  accessibility: {
    handled: [
      'The code is named with its file or language and its number of lines, and can be scrolled with the keyboard.',
      'Added and removed lines say so to screen readers.',
      'Line numbers and signs are not part of what you select.',
    ],
    yours: ['Say in the text around it what the code does.'],
  },
  usage: { use: ['Code, commands and configuration.'], avoid: ['A short name in a sentence. Use `code`.'] },
  related: ['markdown', 'copy-button', 'diff-view', 'tabs'],
});
