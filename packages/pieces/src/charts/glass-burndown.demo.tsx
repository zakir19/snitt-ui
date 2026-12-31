import type { PieceMeta } from '../kit/meta.ts';
import { GlassBurndown } from './glass-burndown.tsx';

export const meta: PieceMeta = {
  title: 'Glass burndown',
  summary: 'Work left is sand in the upper bulb, and each day of finished work settles below as its own stripe, so a slow day is a thin one.',
  play: 'load',
  mood: 'quiet',
  tags: ['chart', 'burndown', 'sprint', 'hourglass', 'sand'],
  height: 440,
};

const days = [
  { name: '1 Jun', done: 9 },
  { name: '2 Jun', done: 12 },
  { name: '3 Jun', done: 3 },
  { name: '4 Jun', done: 11 },
  { name: '5 Jun', done: 8 },
  { name: '8 Jun', done: 10 },
];

export default function Demo() {
  return <GlassBurndown label="Spring catalogue sprint, work left in points" days={days} total={68} />;
}
