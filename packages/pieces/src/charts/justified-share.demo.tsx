import type { PieceMeta } from '../kit/meta.ts';
import { JustifiedShare } from './justified-share.tsx';

export const meta: PieceMeta = {
  title: 'Justified share',
  summary: 'One line of type splits a whole, each name stretched or squeezed to its share, and it is set again when the season changes.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'share', 'typography', 'parts', 'words'],
  height: 320,
  film: ['click:Winter', 'wait:1100', 'click:Summer'],
};

const seasons = [
  { name: 'Spring', values: [300, 270, 250, 160] },
  { name: 'Summer', values: [170, 240, 230, 340] },
  { name: 'Autumn', values: [390, 300, 170, 140] },
  { name: 'Winter', values: [520, 210, 130, 140] },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <JustifiedShare label="Share of sales by kind, season by season" categories={['Coats', 'Boots', 'Packs', 'Tents']} periods={seasons} unit="sales" />
    </div>
  );
}
