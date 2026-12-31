import type { PieceMeta } from '../kit/meta.ts';
import { CrossbarTargets } from './crossbar-targets.tsx';

export const meta: PieceMeta = {
  title: 'Crossbar targets',
  summary: 'Each column jumps at a crossbar set to its target, and one that falls short brings an end of it down to rest on its top and says by how much.',
  play: 'load',
  mood: 'loud',
  tags: ['chart', 'bar', 'target', 'goal', 'high jump'],
  height: 400,
};

const teams = [
  { name: 'Umeå', value: 182, target: 150 },
  { name: 'Uppsala', value: 118, target: 160 },
  { name: 'Luleå', value: 141, target: 120 },
  { name: 'Online', value: 176, target: 200 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <CrossbarTargets label="Repairs finished in December against each target" data={teams} unit="repairs" />
    </div>
  );
}
