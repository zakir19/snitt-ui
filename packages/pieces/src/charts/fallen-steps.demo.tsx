import type { PieceMeta } from '../kit/meta.ts';
import { FallenSteps } from './fallen-steps.tsx';

export const meta: PieceMeta = {
  title: 'Fallen steps',
  summary: 'A running total climbs as a staircase, and holding it drops every step to the floor as that day’s bar.',
  play: 'press',
  mood: 'quiet',
  tags: ['chart', 'cumulative', 'daily', 'bars', 'stairs'],
  height: 390,
};

const repairs = [12, 17, 9, 21, 14, 7, 19, 24, 11, 16, 22, 13].map((value, i) => ({ name: `${i + 3} Mar`, value }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 500 }}>
      <FallenSteps label="Jackets repaired, running total from 3 March" data={repairs} unit="repairs" />
      <p style={{ margin: '6px 0 0', textAlign: 'center', fontSize: 13, color: 'var(--sp-quiet)' }}>Press and hold the stairs</p>
    </div>
  );
}
