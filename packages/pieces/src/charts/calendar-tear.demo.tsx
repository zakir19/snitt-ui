import type { PieceMeta } from '../kit/meta.ts';
import { CalendarTear } from './calendar-tear.tsx';

export const meta: PieceMeta = {
  title: 'Calendar tear',
  summary: 'Each tear of a day calendar drops the top sheet to stand beside the others, and the inked heights on the standing sheets build the trend.',
  play: 'click',
  mood: 'loud',
  times: 3,
  tags: ['chart', 'columns', 'calendar', 'paper', 'daily'],
  height: 390,
};

const days = [
  ['Monday', 1, 24], ['Tuesday', 2, 31], ['Wednesday', 3, 28], ['Thursday', 4, 37], ['Friday', 5, 46],
  ['Monday', 8, 39], ['Tuesday', 9, 52], ['Wednesday', 10, 49], ['Thursday', 11, 61], ['Friday', 12, 70],
].map(([weekday, date, value]) => ({ weekday: String(weekday), date: Number(date), value: Number(value) }));

export default function Demo() {
  return <CalendarTear label="Parcels packed per day, 1 to 12 June" days={days} unit="parcels" torn={4} />;
}
