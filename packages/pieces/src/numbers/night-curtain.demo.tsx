import type { PieceMeta } from '../kit/meta.ts';
import { NightCurtain } from './night-curtain.tsx';

export const meta: PieceMeta = {
  title: 'Night curtain',
  summary: 'City clocks sit on one strip of the world. Drag through the day and the night slides across them, turning each time light or dark exactly at its edge.',
  play: 'drag',
  mood: 'quiet',
  tags: ['time zones', 'world clock', 'day and night', 'slider', 'meeting'],
  controls: { defaultHour: { type: 'range', min: 0, max: 23, step: 1, value: 9, label: 'Hour at the start' } },
  height: 290,
};

const cities = [
  { name: 'Vancouver', offset: -8 },
  { name: 'New York', offset: -5 },
  { name: 'Stockholm', offset: 1 },
  { name: 'Delhi', offset: 5.5 },
  { name: 'Tokyo', offset: 9 },
];

export default function Demo({ defaultHour = 9 }: { defaultHour?: number }) {
  return <NightCurtain key={defaultHour} cities={cities} home="Stockholm" defaultHour={defaultHour} />;
}
