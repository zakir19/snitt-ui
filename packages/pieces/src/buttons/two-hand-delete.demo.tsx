import type { PieceMeta } from '../kit/meta.ts';
import { TwoHandDelete } from './two-hand-delete.tsx';

export const meta: PieceMeta = {
  title: 'Two hand delete',
  summary: 'Delete takes both ends one after the other, each sinking and lighting a lamp, or the first pops back up when its fuse runs out.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'delete', 'confirm', 'safety', 'press'],
  controls: { label: { type: 'text', value: 'Delete 12 drafts' }, seconds: { type: 'range', min: 1, max: 5, step: 0.5, value: 2 } },
  height: 220,
};

export default function Demo({ label = 'Delete 12 drafts', seconds = 2 }: { label?: string; seconds?: number }) {
  return (
    <TwoHandDelete window={seconds * 1000} aria-label={label}>
      {label}
    </TwoHandDelete>
  );
}
