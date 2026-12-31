import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Tool call',
  category: 'ai',
  summary: 'Shows the tools an agent runs: state, input, result, errors and retry.',
  aliases: ['ToolInvocation', 'ToolCard', 'Tool', 'ActionTrace', 'ChainOfThought'],
  status: 'preview',
  anatomy: `<ToolCallGroup parts={message.parts.filter((part) => part.type.startsWith('tool-'))} />`,
  parts: ['ToolCall', 'ToolCallGroup', 'ToolValue'],
  motion: 'The step at work comes loose from the block. Its tick draws, it joins again, and when everything is done the steps fold into one line.',
  examples: [
    { id: 'run', title: 'A run of tools', description: 'Pass the tool parts of a message. The group follows their states.' },
    { id: 'single', title: 'One call with its own view', description: 'A renderer per tool name decides how input and result look. Anything else gets a readable fallback.' },
    { id: 'failed', title: 'When a step fails', description: 'A failed step stays open and offers to try again.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves between the summary and the steps.' },
    { keys: ['Enter'], does: 'Shows or hides the steps, or the details of one step.' },
    { keys: ['Space'], does: 'Same as Enter.' },
  ],
  accessibility: {
    handled: [
      'Each state has its own icon shape and, unless it succeeded, a word.',
      'A failure and the end of a run are announced once.',
      'Half streamed or missing input is shown as such and never breaks the row.',
    ],
    yours: ['Give tools readable names with `title` or a renderer.'],
  },
  usage: {
    use: ['Showing what an agent did on the way to an answer.'],
    avoid: ['A plan the person should follow or check off. Use Plan.'],
  },
  related: ['approval', 'reasoning', 'plan'],
});
