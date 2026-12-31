import type { PieceMeta } from '../kit/meta.ts';
import { PendulumRank } from './pendulum-rank.tsx';

export const meta: PieceMeta = {
  title: 'Pendulum rank',
  summary: 'Letters hung from a beam swing at slightly different speeds, snake past each other and all come to rest straight down at once.',
  play: 'load',
  mood: 'loud',
  tags: ['heading', 'pendulum', 'physics', 'reveal', 'letters'],
  controls: {
    text: { type: 'text', value: 'Swing season' },
    duration: { type: 'range', min: 2000, max: 6000, step: 200, value: 3200 },
  },
  height: 260,
};

export default function Demo({ text = 'Swing season', duration = 3200 }: { text?: string; duration?: number }) {
  return (
    <h2 style={{ fontSize: 'clamp(46px, 14vw, 72px)', fontWeight: 750, letterSpacing: '-0.01em', margin: 0 }}>
      <PendulumRank key={text + duration} duration={duration}>
        {text}
      </PendulumRank>
    </h2>
  );
}
