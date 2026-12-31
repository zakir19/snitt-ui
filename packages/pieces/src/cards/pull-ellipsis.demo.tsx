import type { PieceMeta } from '../kit/meta.ts';
import { PullEllipsis } from './pull-ellipsis.tsx';

export const meta: PieceMeta = {
  title: 'Pull ellipsis',
  summary: 'Pull down the three dots that end a cut-off summary and the rest unrolls line by line from a roller, or reels back if you let go early.',
  play: 'drag',
  mood: 'quiet',
  tags: ['card', 'read more', 'expand', 'drag', 'paper'],
  height: 360,
};

export default function Demo() {
  return (
    <PullEllipsis
      title="Why our shells last"
      more={
        <p>
          the water stays out long after the coating has worn. When a tape lifts, send the jacket in. We strip it, press on a new one and test it under running water before it goes home. Most repairs take nine days, and the first one is free.
        </p>
      }
    >
      We tape every seam by hand, with tape so wide that
    </PullEllipsis>
  );
}
