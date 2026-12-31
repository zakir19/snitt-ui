import type { PieceMeta } from '../kit/meta.ts';
import { LatchSwitch } from './latch-switch.tsx';

export const meta: PieceMeta = {
  title: 'Latch switch',
  summary: 'A bolt slides across and lifts the pin above it on its way, and the pin drops back behind it with a small bounce.',
  play: 'click',
  mood: 'quiet',
  tags: ['switch', 'toggle', 'bolt', 'physical', 'form'],
  controls: { label: { type: 'text', value: 'Lock the workshop' } },
  height: 200,
};

export default function Demo({ label = 'Lock the workshop' }: { label?: string }) {
  return <LatchSwitch>{label}</LatchSwitch>;
}
