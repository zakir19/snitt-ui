import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Reasoning',
  category: 'ai',
  summary: 'The thinking before an answer: a small window while it streams, then one line.',
  aliases: ['Thinking', 'ChainOfThought', 'ThoughtProcess', 'Think'],
  status: 'preview',
  anatomy: `<Reasoning streaming={part.state === 'streaming'}>
  <ReasoningTrigger />
  <ReasoningContent>{part.text}</ReasoningContent>
</Reasoning>`,
  parts: ['Reasoning', 'ReasoningTrigger', 'ReasoningContent'],
  motion: 'While the model thinks, a three line window follows along. When it is done the window folds into one line, unless you opened or closed it yourself.',
  examples: [
    { id: 'stream', title: 'While it thinks' },
    { id: 'finished', title: 'A saved message', description: 'Pass `duration` when your backend knows how long it took.' },
    { id: 'open', title: 'Open from the start' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'Opens or closes the reasoning.' },
    { keys: ['Space'], does: 'Same as Enter.' },
  ],
  accessibility: {
    handled: [
      'Only the start and the end of the thinking are announced, not every word.',
      'The open text can be focused and scrolled from the keyboard.',
    ],
  },
  usage: {
    use: ['Reasoning or a reasoning summary that a model sends before its answer.'],
    avoid: ['Tool calls and their results. Use Tool call.'],
  },
  related: ['tool-call', 'collapsible'],
});
