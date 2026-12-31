import type { PieceMeta } from '../kit/meta.ts';
import { SlackPoints } from './slack-points.tsx';

export const meta: PieceMeta = {
  title: 'Slack points',
  summary: 'Each estimate is a peg in a slot that you push back and forth, and it stops with a knock at the ends of its confidence interval.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'interval', 'uncertainty', 'estimate', 'test'],
  height: 360,
};

const tests = [
  { name: 'Size guide on top', value: 2.3, low: -0.8, high: 4.2 },
  { name: 'One-page checkout', value: 6, low: 4.4, high: 7.6 },
  { name: 'Photo reviews', value: 0.9, low: -2.2, high: 4 },
  { name: 'Free returns banner', value: 4.1, low: 1.8, high: 6.4 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <SlackPoints label="Change in completed orders from four page tests" data={tests} unit="%" />
    </div>
  );
}
