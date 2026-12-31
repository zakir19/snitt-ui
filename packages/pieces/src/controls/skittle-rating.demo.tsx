import type { PieceMeta } from '../kit/meta.ts';
import { SkittleRating } from './skittle-rating.tsx';

export const meta: PieceMeta = {
  title: 'Skittle rating',
  summary: 'A ball rolls along five standing skittles and knocks over as many as your score, and lowering it stands them up again.',
  play: 'click',
  mood: 'loud',
  tags: ['rating', 'skittles', 'bowling', 'score', 'form'],
  controls: { legend: { type: 'text', value: 'Rate your repair' } },
  height: 260,
};

export default function Demo({ legend = 'Rate your repair' }: { legend?: string }) {
  return <SkittleRating legend={legend} />;
}
