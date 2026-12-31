import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Context meter',
  category: 'ai',
  summary: 'How much of the model’s context is used and what it has cost, with a breakdown.',
  aliases: ['Context', 'TokenUsage', 'UsageMeter', 'CostMeter'],
  status: 'preview',
  anatomy: `<ContextMeter used={64000} limit={200000} parts={parts} cost={{ amount: 0.42, currency: 'USD' }} />`,
  parts: ['ContextMeter'],
  motion: 'The ring moves round and the share rolls as the conversation grows. Press it and the bar pours in part by part.',
  examples: [
    { id: 'basic', title: 'Beside the composer' },
    { id: 'full', title: 'Filling up', description: 'It warns from `warnAt`, in words as well as colour.' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'Opens the breakdown.' },
    { keys: ['Escape'], does: 'Closes it and returns to the meter.' },
  ],
  accessibility: {
    handled: [
      'The button is named with the share that is used.',
      'Every part of the bar is listed with its number.',
      'Reaching the warning and full levels is announced.',
    ],
  },
  usage: {
    use: ['Agent and chat products where long conversations run out of room.'],
    avoid: ['A quota or storage level. Use Meter.'],
  },
  related: ['meter', 'progress-circle'],
});
