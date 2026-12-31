import type { PieceMeta } from '../kit/meta.ts';
import { DanglingHands } from './dangling-hands.tsx';

export const meta: PieceMeta = {
  title: 'Dangling hands',
  summary: 'Point at the clock and its hands shake loose, drop and swing about six, then wind back to the time when you leave.',
  play: 'hover',
  mood: 'quiet',
  tags: ['clock', 'time', 'hours', 'schedule', 'icon'],
  controls: { size: { type: 'range', min: 40, max: 200, step: 4, value: 156 }, time: { type: 'text', value: '10:10' } },
  height: 300,
};

export default function Demo({ size = 156, time = '10:10' }: { size?: number; time?: string }) {
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <DanglingHands size={size} time={time} label="Shop opens" />
      <span style={{ color: 'var(--sp-quiet)', fontSize: 14 }}>The shop opens at {time}</span>
    </div>
  );
}
