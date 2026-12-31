import type { PieceMeta } from '../kit/meta.ts';
import { PushpinChip } from './pushpin-chip.tsx';

export const meta: PieceMeta = {
  title: 'Pushpin chip',
  summary: 'A pin drives into the chip you choose, which swings crooked on that one point and squares up when the pin comes out.',
  play: 'click',
  mood: 'quiet',
  tags: ['chip', 'filter', 'tag', 'pin', 'notice board'],
  controls: { label: { type: 'text', value: 'Waterproof' } },
  height: 220,
};

export default function Demo({ label = 'Waterproof' }: { label?: string }) {
  return (
    <div role="group" aria-label="Filter jackets" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '18px 14px', width: 280 }}>
      <PushpinChip>{label}</PushpinChip>
      <PushpinChip defaultChecked tilt={6}>
        Recycled
      </PushpinChip>
      <PushpinChip>Under €100</PushpinChip>
      <PushpinChip>Wool</PushpinChip>
    </div>
  );
}
