import type { PieceMeta } from '../kit/meta.ts';
import { WeekdayTowers } from './weekday-towers.tsx';

export const meta: PieceMeta = {
  title: 'Weekday towers',
  summary: 'The days of a month hop out of their calendar and stack into seven towers by weekday, and one more press sends each one home to its date.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'calendar', 'weekday', 'stacked', 'regroup'],
  height: 400,
};

const february = [38, 34, 41, 47, 62, 88, 52, 35, 31, 44, 49, 66, 94, 57, 41, 37, 39, 52, 71, 97, 49, 33, 36, 46, 55, 68, 91, 60];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 420 }}>
      <WeekdayTowers label="Orders in February 2027" values={february} unit="orders" />
    </div>
  );
}
