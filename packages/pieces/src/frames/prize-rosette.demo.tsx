import type { PieceMeta } from '../kit/meta.ts';
import { PrizeRosette } from './prize-rosette.tsx';

export const meta: PieceMeta = {
  title: 'Prize rosette',
  summary: 'Pleats fan round one after another behind a rank, then two ribbon tails drop from behind it and swing to rest.',
  play: 'load',
  mood: 'loud',
  tags: ['badge', 'award', 'ribbon', 'rank', 'winner'],
  controls: { caption: { type: 'text', value: 'Most repaired jacket of the year' } },
  height: 380,
};

export default function Demo({ caption = 'Most repaired jacket of the year' }: { caption?: string }) {
  return (
    <PrizeRosette key={caption} rank={1} suffix="st">
      {caption}
    </PrizeRosette>
  );
}
