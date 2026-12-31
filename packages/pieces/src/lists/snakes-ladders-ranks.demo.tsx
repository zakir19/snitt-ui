import type { PieceMeta } from '../kit/meta.ts';
import { PauseMotion } from '../kit/pause.tsx';
import { SnakesLaddersRanks } from './snakes-ladders-ranks.tsx';

export const meta: PieceMeta = {
  title: 'Snakes ladders ranks',
  summary: 'When a leaderboard changes, the row that climbs goes up a ladder and the one that falls slides down a chute, each as long as the move.',
  play: 'loop',
  mood: 'loud',
  tags: ['leaderboard', 'ranking', 'live', 'ladder', 'game'],
  height: 340,
};

const sellers = [
  { name: 'Maja Lindqvist', score: 48 },
  { name: 'Aksel Berg', score: 44 },
  { name: 'Noor Haddad', score: 41 },
  { name: 'Jonas Ek', score: 37 },
  { name: 'Elin Sand', score: 35 },
];

export default function Demo() {
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 8, width: '100%' }}>
      <SnakesLaddersRanks items={sellers} />
      <PauseMotion style={{ minWidth: 40, minHeight: 40 }} />
    </div>
  );
}
