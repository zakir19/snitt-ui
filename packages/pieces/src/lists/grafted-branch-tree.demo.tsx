import type { PieceMeta } from '../kit/meta.ts';
import { GraftedBranchTree } from './grafted-branch-tree.tsx';

export const meta: PieceMeta = {
  title: 'Grafted branch tree',
  summary: 'Move a file in a tree and it is cut at a slant, carried over and grafted onto the new folder, where binding wraps the joint.',
  play: 'drag',
  mood: 'loud',
  tags: ['tree', 'files', 'folder', 'drag', 'move'],
  height: 360,
  film: ['click:packing-list.pdf', 'click:Winter'],
};

const folders = [
  { name: 'Spring', files: ['packing-list.pdf', 'price-sheet.xlsx'] },
  { name: 'Summer', files: ['tent-photos.zip'] },
  { name: 'Winter', files: ['supplier-terms.pdf', 'size-chart.png'] },
];

export default function Demo() {
  return <GraftedBranchTree folders={folders} />;
}
