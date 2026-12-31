import type { PieceMeta } from '../kit/meta.ts';
import { CorkStopperCheck } from './cork-stopper-check.tsx';

export const meta: PieceMeta = {
  title: 'Cork stopper check',
  summary: 'Ticking squeezes the cork into the bottle neck until it sits flush, and unticking pops it back out with a little hop.',
  play: 'click',
  mood: 'quiet',
  tags: ['checkbox', 'cork', 'bottle', 'add-on', 'form'],
  controls: { label: { type: 'text', value: 'Boot oil' } },
  height: 240,
};

export default function Demo({ label = 'Boot oil' }: { label?: string }) {
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      <CorkStopperCheck>{label}</CorkStopperCheck>
      <CorkStopperCheck defaultChecked>Shell wash</CorkStopperCheck>
      <CorkStopperCheck>Wax balm</CorkStopperCheck>
    </div>
  );
}
