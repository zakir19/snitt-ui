import type { PieceMeta } from '../kit/meta.ts';
import { ChairsUpHours } from './chairs-up-hours.tsx';

export const meta: PieceMeta = {
  title: 'Chairs up hours',
  summary: 'Every day of the week is a table with a chair for each hour. Closed hours stand upside down on it, and today is set as you arrive.',
  play: 'load',
  mood: 'quiet',
  tags: ['opening hours', 'week', 'shop', 'café', 'contact'],
  height: 480,
};

const days = [
  { name: 'Mon' },
  { name: 'Tue', open: [10, 18] },
  { name: 'Wed', open: [10, 18] },
  { name: 'Thu', open: [10, 20] },
  { name: 'Fri', open: [10, 18] },
  { name: 'Sat', open: [11, 16] },
  { name: 'Sun', open: [12, 16] },
] as const;

export default function Demo() {
  return <ChairsUpHours title="The shop in Umeå" days={days} today="Thu" />;
}
