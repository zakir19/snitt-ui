import type { PieceMeta } from '../kit/meta.ts';
import { TwinTag } from './twin-tag.tsx';

export const meta: PieceMeta = {
  title: 'Twin tag',
  summary: 'Type a name that is taken and the tag that already has it swings down the rail, so that the two clack together.',
  play: 'type',
  mood: 'loud',
  tags: ['input', 'username', 'availability', 'tag', 'pendulum'],
  controls: { label: { type: 'text', value: 'Name your shop' } },
  height: 280,
};

export default function Demo({ label = 'Name your shop' }: { label?: string }) {
  return <TwinTag label={label} taken={['Nordlund & Co', 'Fjell Fabrics']} />;
}
