import type { PieceMeta } from '../kit/meta.ts';
import { MoonPhase } from './moon-phase.tsx';

export const meta: PieceMeta = {
  title: 'Moon phase',
  summary: 'A moon in a small watch window wanes as far as your membership has run out, and turns on to a full one when you renew.',
  play: 'load',
  mood: 'quiet',
  tags: ['card', 'membership', 'renewal', 'moon', 'watch'],
  controls: { left: { type: 'range', min: 0, max: 1, step: 0.05, value: 0.2 } },
  height: 320,
};

export default function Demo({ left = 0.2 }: { left?: number }) {
  return (
    <MoonPhase
      key={left}
      left={left}
      renewed={
        <>
          <strong>Paid until 12 January 2028</strong>
          Thank you, Jonas. A full year again.
        </>
      }
    >
      <strong>16 days of Crew left</strong>
      Your membership ends on 12 January.
    </MoonPhase>
  );
}
