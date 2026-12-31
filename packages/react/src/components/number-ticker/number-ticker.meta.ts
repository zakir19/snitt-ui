import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Number ticker',
  category: 'motion',
  summary: 'A number whose digits roll to the new value.',
  aliases: ['NumberFlow', 'AnimatedNumber', 'CountUp', 'SlidingNumber', 'RollingNumber'],
  anatomy: `<NumberTicker value={total} format={{ style: 'currency', currency: 'SEK' }} />`,
  parts: ['NumberTicker'],
  motion:
    'Only the digits that changed roll, up when the number grows and down when it shrinks.',
  examples: [
    { id: 'basic', title: 'Quantity and total', description: 'Only the digits that differ move: up when the number grows, down when it shrinks.' },
  ],
  accessibility: {
    handled: ['Screen readers get the finished number, never the digits on their way.'],
    yours: ['Put it in a status region if a change should be announced.'],
  },
  related: ['swap', 'stat', 'number-field'],
});
