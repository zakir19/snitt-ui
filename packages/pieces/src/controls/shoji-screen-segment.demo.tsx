import type { PieceMeta } from '../kit/meta.ts';
import { ShojiScreenSegment } from './shoji-screen-segment.tsx';

export const meta: PieceMeta = {
  title: 'Shoji screen segment',
  summary: 'Every option but the chosen one sits behind a paper screen, and choosing slides a screen off it and across the one you left.',
  play: 'click',
  mood: 'quiet',
  tags: ['segmented control', 'radio', 'shoji', 'sliding', 'paper'],
  controls: { legend: { type: 'text', value: 'Sales by' } },
  height: 220,
};

export default function Demo({ legend = 'Sales by' }: { legend?: string }) {
  return (
    <ShojiScreenSegment
      legend={legend}
      defaultValue="month"
      options={[
        { value: 'day', label: 'Day' },
        { value: 'week', label: 'Week' },
        { value: 'month', label: 'Month' },
      ]}
    />
  );
}
