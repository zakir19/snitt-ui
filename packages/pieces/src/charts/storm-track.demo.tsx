import type { PieceMeta } from '../kit/meta.ts';
import { StormTrack } from './storm-track.tsx';

export const meta: PieceMeta = {
  title: 'Storm track',
  summary: 'Orders and returns travel as a storm track, and each press of Next day moves the eye one forecast circle further into the widening cone.',
  play: 'click',
  times: 3,
  mood: 'quiet',
  tags: ['chart', 'forecast', 'scatter', 'uncertainty', 'weather'],
  height: 420,
};

const past = [
  { name: '20 Dec', x: 4.1, y: 520 },
  { name: '21 Dec', x: 4.4, y: 566 },
  { name: '22 Dec', x: 4.3, y: 618 },
  { name: '23 Dec', x: 4.9, y: 604 },
  { name: '24 Dec', x: 5.8, y: 470 },
  { name: '25 Dec', x: 6.2, y: 340 },
  { name: '26 Dec', x: 6.9, y: 312 },
];

const ahead = [
  { name: '27 Dec', x: 8.1, y: 330, give: [0.6, 28] },
  { name: '28 Dec', x: 9.4, y: 368, give: [1, 46] },
  { name: '29 Dec', x: 10.3, y: 430, give: [1.4, 64] },
  { name: '30 Dec', x: 10.6, y: 502, give: [1.8, 82] },
  { name: '31 Dec', x: 10.2, y: 548, give: [2.2, 98] },
] as const;

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <StormTrack label="Orders a day against return rate" past={past} ahead={ahead} names={['Return rate', 'Orders']} units={['%', ' orders']} />
    </div>
  );
}
