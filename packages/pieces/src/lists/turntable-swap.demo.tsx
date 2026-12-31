import type { PieceMeta } from '../kit/meta.ts';
import { TurntableSwap } from './turntable-swap.tsx';

export const meta: PieceMeta = {
  title: 'Turntable swap',
  summary: 'Pick two tiles and a round plate slides under them and turns half way round, carrying both while they stay upright.',
  play: 'click',
  mood: 'loud',
  tags: ['grid', 'swap', 'reorder', 'tiles', 'railway'],
  height: 320,
  film: ['click:Parcels', 'click:Returns'],
};

const tiles = [
  { title: 'Orders', detail: '18 new' },
  { title: 'Parcels', detail: '6 to pack' },
  { title: 'Returns', detail: '2 open' },
  { title: 'Stock', detail: '4 low' },
  { title: 'Repairs', detail: '9 in' },
  { title: 'Staff', detail: '4 today' },
];

export default function Demo() {
  return <TurntableSwap items={tiles} />;
}
