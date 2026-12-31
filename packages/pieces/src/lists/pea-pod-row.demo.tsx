import type { PieceMeta } from '../kit/meta.ts';
import { PeaPodRow } from './pea-pod-row.tsx';

export const meta: PieceMeta = {
  title: 'Pea pod row',
  summary: 'A row splits along its seam like a pod, and the details inside roll to their places one behind another and bump to a stop.',
  play: 'click',
  mood: 'loud',
  tags: ['accordion', 'expand', 'row', 'garden', 'details'],
  height: 360,
};

const pods = [
  { title: 'Storm shell', note: 'Jacket', peas: [{ value: '38', label: 'in stock' }, { value: '5', label: 'sizes' }, { value: '€289', label: 'price' }, { value: '3', label: 'colours' }] },
  { title: 'Fell trousers', note: 'Trousers', peas: [{ value: '12', label: 'in stock' }, { value: '6', label: 'sizes' }, { value: '€149', label: 'price' }, { value: '2', label: 'colours' }] },
  { title: 'Wool liners', note: 'Gloves', peas: [{ value: '96', label: 'in stock' }, { value: '3', label: 'sizes' }, { value: '€25', label: 'price' }, { value: '4', label: 'colours' }] },
];

export default function Demo() {
  return <PeaPodRow items={pods} />;
}
