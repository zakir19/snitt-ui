import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { PleatedWeeks } from './pleated-weeks.tsx';

export const meta: PieceMeta = {
  title: 'Pleated weeks',
  summary: 'Sixteen weeks are folded like a paper fan, and pulling along it opens one week flat while the others stay pleated edge on.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'timeline', 'week', 'paper', 'fold'],
  height: 380,
};

const shape = [0.95, 0.82, 0.8, 0.86, 1.05, 1.3, 1.1];
const weeks = Array.from({ length: 16 }, (_, week) => ({
  name: `Week ${36 + week}`,
  days: shape.map((share, day) => Math.round((110 + week * 6 + noise(week / 1.7, 2) * 80) * share + (noise(week * 7 + day, 5) - 0.5) * 60)),
}));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <PleatedWeeks label="Orders per day, weeks 36 to 51" weeks={weeks} unit="orders" />
    </div>
  );
}
