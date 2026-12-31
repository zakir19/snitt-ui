import type { PieceMeta } from '../kit/meta.ts';
import { CogRatio } from './cog-ratio.tsx';

export const meta: PieceMeta = {
  title: 'Cog ratio',
  summary: 'Two amounts are meshed gears with teeth in proportion, and turning the big one once spins the small one as many times as it fits.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'ratio', 'gears', 'compare', 'turns'],
  height: 500,
  film: ['click:Turn once', 'wait:2400', 'click:Wind back'],
};

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 440 }}>
      <CogRatio
        label="Jackets and tents sold this season"
        values={[
          { name: 'Jackets', value: 1400 },
          { name: 'Tents', value: 400 },
        ]}
      />
    </div>
  );
}
