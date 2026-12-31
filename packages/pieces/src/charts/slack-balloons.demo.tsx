import type { PieceMeta } from '../kit/meta.ts';
import { SlackBalloons } from './slack-balloons.tsx';

export const meta: PieceMeta = {
  title: 'Slack balloons',
  summary: 'Let the price rises out of yearly figures and each balloon shrinks to its real size, inside the printed outline of the old one.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'inflation', 'real value', 'money', 'balloon'],
  height: 440,
};

const revenue = [
  { name: '2021', value: 41, prices: 100 },
  { name: '2022', value: 46, prices: 111 },
  { name: '2023', value: 52, prices: 122 },
  { name: '2024', value: 55, prices: 127 },
  { name: '2025', value: 58, prices: 130 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 420 }}>
      <SlackBalloons label="Revenue by year, millions of kronor" data={revenue} unit="M kr" />
    </div>
  );
}
