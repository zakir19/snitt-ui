import type { PieceMeta } from '../kit/meta.ts';
import { SpineOutFilter } from './spine-out-filter.tsx';

export const meta: PieceMeta = {
  title: 'Spine out filter',
  summary: 'Filtering turns every row that does not match edge on, so it stands as a thin spine and you see how many are hidden and where.',
  play: 'type',
  mood: 'quiet',
  tags: ['filter', 'search', 'list', 'books', 'hidden'],
  height: 460,
  film: ['focus', 'type:sea'],
};

const books = [
  { title: 'The winter sea', detail: 'Ida Norell' },
  { title: 'Knots that hold', detail: 'Per Wiklund' },
  { title: 'Above the treeline', detail: 'Sara Åhlén' },
  { title: 'Sea kayak routes', detail: 'Jonas Ek' },
  { title: 'Mending wool', detail: 'Noor Haddad' },
  { title: 'Bread on a fire', detail: 'Aksel Berg' },
  { title: 'Seasons on the fell', detail: 'Maja Lindqvist' },
  { title: 'Reading the weather', detail: 'Olof Dahl' },
];

export default function Demo() {
  return <SpineOutFilter items={books} style={{ alignSelf: 'start' }} />;
}
