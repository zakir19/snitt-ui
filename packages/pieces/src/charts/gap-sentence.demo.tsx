import type { PieceMeta } from '../kit/meta.ts';
import { formatNumber } from '../kit/scale.ts';
import { GapSentence } from './gap-sentence.tsx';

export const meta: PieceMeta = {
  title: 'Gap sentence',
  summary: 'Press a word in the sentence above the chart and it rolls to the next one, while the same bars travel to their new answer.',
  play: 'click',
  mood: 'quiet',
  times: 2,
  tags: ['chart', 'bar', 'sentence', 'filter', 'ranking'],
  height: 400,
};

const sentence = [
  'Show ',
  { name: 'Measure', options: ['pieces', 'revenue', 'returns'] },
  ' in ',
  { name: 'Store', options: ['Stockholm', 'Göteborg', 'Malmö'] },
  ' this ',
  { name: 'Period', options: ['week', 'month', 'year'] },
  '.',
];

// Price in euro, pieces sold in a week in each store, and the share that comes back.
const products = [
  { name: 'Shell jackets', price: 320, week: [64, 41, 22], back: 0.07 },
  { name: 'Fleece', price: 110, week: [88, 49, 57], back: 0.05 },
  { name: 'Boots', price: 210, week: [51, 66, 31], back: 0.16 },
  { name: 'Wool socks', price: 18, week: [142, 97, 74], back: 0.01 },
  { name: 'Backpacks', price: 160, week: [33, 27, 46], back: 0.03 },
];

const answer = ([measure, store, period]: string[]) => {
  const place = ['Stockholm', 'Göteborg', 'Malmö'].indexOf(store ?? '');
  const weeks = { week: 1, month: 4.3, year: 49 }[period ?? 'week'] ?? 1;
  return products.map(({ name, price, week, back }, index) => {
    // Over longer periods the seasons even out, so the order shifts a little.
    const pieces = (week[place] ?? 0) * weeks * (weeks > 1 ? 1 + ((index * 3 + place) % 5) * 0.09 * (weeks > 10 ? 2 : 1) : 1);
    const value = measure === 'revenue' ? pieces * price : measure === 'returns' ? pieces * back : pieces;
    return { name, value: Math.round(value) };
  });
};

const format = (value: number, [measure]: string[]) => (measure === 'revenue' ? `€${formatNumber(value)}` : formatNumber(value));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 420 }}>
      <GapSentence label="Products by sales" sentence={sentence} answer={answer} format={format} />
    </div>
  );
}
