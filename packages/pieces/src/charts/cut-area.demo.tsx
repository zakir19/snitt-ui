import type { PieceMeta } from '../kit/meta.ts';
import { CutArea } from './cut-area.tsx';

export const meta: PieceMeta = {
  title: 'Cut area',
  summary: 'Point at a day and the area comes apart there, with everything before it on one side and everything after on the other.',
  play: 'pointer',
  mood: 'quiet',
  tags: ['chart', 'area', 'time', 'trend', 'compare'],
  height: 340,
};

const orders = [184, 201, 176, 238, 262, 251, 219, 274, 308, 291, 335, 322, 361, 348].map((value, index) => ({ name: `${index + 1} Dec`, value }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <CutArea label="Orders per day, 1 to 14 December" data={orders} unit="orders" />
    </div>
  );
}
