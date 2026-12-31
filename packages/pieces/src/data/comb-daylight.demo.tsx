import type { PieceMeta } from '../kit/meta.ts';
import { CombDaylight } from './comb-daylight.tsx';

export const meta: PieceMeta = {
  title: 'Comb daylight',
  summary: 'Each day is a comb of meetings, and sliding the combs over one another lets light fall only through the hours everyone has free.',
  play: 'click',
  mood: 'loud',
  tags: ['calendar', 'availability', 'schedule', 'meeting', 'team'],
  height: 390,
};

const people = [
  {
    name: 'Maja',
    meetings: [
      [8, 9.5],
      [13, 14],
    ],
  },
  {
    name: 'Aksel',
    meetings: [
      [9, 10.5],
      [14, 15],
    ],
  },
  {
    name: 'Noor',
    meetings: [
      [11.5, 13],
      [16, 17],
    ],
  },
  {
    name: 'Jonas',
    meetings: [
      [9.5, 10],
      [12, 13.5],
      [15, 15.5],
    ],
  },
] as const;

export default function Demo() {
  return <CombDaylight people={people} />;
}
