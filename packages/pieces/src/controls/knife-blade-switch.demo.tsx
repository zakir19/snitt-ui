import type { PieceMeta } from '../kit/meta.ts';
import { KnifeBladeSwitch } from './knife-blade-switch.tsx';

export const meta: PieceMeta = {
  title: 'Knife blade switch',
  summary: 'Copper blades swing down on their hinges into sprung jaws, which spread to let them in and clamp, and the lamp lights.',
  play: 'click',
  mood: 'loud',
  tags: ['switch', 'toggle', 'electrical', 'copper', 'lever'],
  controls: { label: { type: 'text', value: 'Workshop power' } },
  height: 340,
};

export default function Demo({ label = 'Workshop power' }: { label?: string }) {
  return <KnifeBladeSwitch>{label}</KnifeBladeSwitch>;
}
