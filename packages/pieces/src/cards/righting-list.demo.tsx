import type { PieceMeta } from '../kit/meta.ts';
import { RightingList } from './righting-list.tsx';

export const meta: PieceMeta = {
  title: 'Righting list',
  summary: 'A settings card heels over a little further with every unsaved change, and saving lets it roll upright past level and rock still.',
  play: 'click',
  mood: 'quiet',
  tags: ['card', 'settings', 'unsaved', 'save', 'ship'],
  height: 360,
};

export default function Demo() {
  return (
    <RightingList
      title="Stock alerts"
      settings={[
        { label: 'Low stock email', saved: false, draft: true },
        { label: 'Reorder by itself', saved: false, draft: true },
        { label: 'Hide sold out sizes', saved: true, draft: false },
        { label: 'Weekly summary', saved: true },
      ]}
    />
  );
}
