import type { PieceMeta } from '../kit/meta.ts';
import { PostmarkedEvents } from './postmarked-events.tsx';

export const meta: PieceMeta = {
  title: 'Postmarked events',
  summary: 'Press a date and a postmark falls on it, with wavy cancel lines that run along the year for exactly as long as the event lasted.',
  play: 'click',
  mood: 'quiet',
  tags: ['chart', 'timeline', 'events', 'stamp', 'gantt'],
  height: 480,
};

const events = [
  { name: 'Repair weeks', from: '2026-01-12', to: '2026-05-29' },
  { name: 'Trail fund', from: '2026-03-30', to: '2026-09-30' },
  { name: 'Field tests', from: '2026-06-01', to: '2026-11-13' },
  { name: 'Winter fitting', from: '2026-08-03', to: '2026-12-22' },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <PostmarkedEvents label="Our year in Stockholm" events={events} />
    </div>
  );
}
