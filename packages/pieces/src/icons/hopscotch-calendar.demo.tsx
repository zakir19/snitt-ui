import type { PieceMeta } from '../kit/meta.ts';
import { HopscotchCalendar } from './hopscotch-calendar.tsx';

export const meta: PieceMeta = {
  title: 'Hopscotch calendar',
  summary: 'Point at the calendar and a marker hops day by day from the first of the month to today, turning at the end of each row.',
  play: 'hover',
  mood: 'quiet',
  tags: ['calendar', 'date', 'today', 'schedule', 'icon'],
  controls: { size: { type: 'range', min: 64, max: 220, step: 4, value: 168 }, today: { type: 'range', min: 1, max: 31, step: 1, value: 18 } },
  height: 300,
};

export default function Demo({ size = 168, today = 18 }: { size?: number; today?: number }) {
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 16 }}>
      <HopscotchCalendar size={size} today={today} label="Delivery calendar" />
      <span style={{ color: 'var(--sp-quiet)', fontSize: 14 }}>Delivery calendar</span>
    </div>
  );
}
