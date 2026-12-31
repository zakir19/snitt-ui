import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Markdown',
  category: 'ai',
  summary: 'Shows Markdown safely, and reads well while it is still being written.',
  aliases: ['Response', 'MarkdownRenderer', 'StreamingMarkdown', 'Streamdown', 'ReactMarkdown'],
  status: 'preview',
  anatomy: `<Markdown streaming={message.status === 'streaming'}>{text}</Markdown>`,
  parts: ['Markdown'],
  motion: 'New words fade in where they land. Nothing that is already written moves or flashes.',
  examples: [
    { id: 'basic', title: 'A reply', description: 'Headings, lists, tasks, tables and code.' },
    { id: 'streaming', title: 'While it is written', description: 'Half written bold, links and tables do not flash.' },
    {
      id: 'safety',
      title: 'Text you do not trust',
      description: 'No HTML, no script addresses, and pictures only from sites you name.',
    },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through links, code and wide tables.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Scrolls a focused table or piece of code.' },
  ],
  accessibility: {
    handled: [
      'Real headings, lists and tables.',
      'Each block follows the direction of its own language.',
      'Task boxes say whether they are done.',
    ],
    yours: [
      'Start headings at a level that fits the page around it, or replace them with `components`.',
      'Keep `highlight` and `components` the same between renders, so finished blocks stay finished.',
    ],
  },
  usage: {
    use: ['Replies from a model, comments and descriptions written in Markdown.'],
    avoid: ['Your own long articles with HTML in them. Use `Prose` around your build’s output.'],
  },
  related: ['code-block', 'message', 'prose', 'typography'],
});
