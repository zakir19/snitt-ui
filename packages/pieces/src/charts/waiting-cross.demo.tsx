import type { PieceMeta } from '../kit/meta.ts';
import { WaitingCross } from './waiting-cross.tsx';

export const meta: PieceMeta = {
  title: 'Waiting cross',
  summary: 'Point inside the band between orders received and sent, and a cross reads how many wait with one arm and how long with the other.',
  play: 'pointer',
  mood: 'quiet',
  tags: ['chart', 'area', 'queue', 'backlog', 'time'],
  height: 360,
};

const received = [38, 44, 52, 71, 96, 88, 61, 42, 35, 40, 48, 45, 50, 46];
const sent = [36, 38, 38, 40, 40, 42, 44, 60, 84, 88, 70, 52, 48, 47];
const days = received.map((value, index) => ({ name: `${index + 1} Dec`, received: value, sent: sent[index] ?? 0 }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <WaitingCross label="Orders received and sent, 1 to 14 December" days={days} waiting={30} />
    </div>
  );
}
