import type { PieceMeta } from '../kit/meta.ts';
import { OverhandKnotCheck } from './overhand-knot-check.tsx';

export const meta: PieceMeta = {
  title: 'Overhand knot check',
  summary: 'The slack cord across the box loops over itself and pulls tight into a knot, and unticking loosens it into a line.',
  play: 'click',
  mood: 'quiet',
  tags: ['checkbox', 'knot', 'cord', 'rope', 'form'],
  controls: { label: { type: 'text', value: 'Keep me signed in' } },
  height: 220,
};

export default function Demo({ label = 'Keep me signed in' }: { label?: string }) {
  return (
    <div style={{ display: 'grid', justifyItems: 'start', gap: 10 }}>
      <OverhandKnotCheck>{label}</OverhandKnotCheck>
      <OverhandKnotCheck defaultChecked>Email my receipt</OverhandKnotCheck>
    </div>
  );
}
