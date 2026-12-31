import type { PieceMeta } from '../kit/meta.ts';
import { FingerpostDistances } from './fingerpost-distances.tsx';

export const meta: PieceMeta = {
  title: 'Fingerpost distances',
  summary: 'Sign boards as long as the way to each store swing round the post, change places and find new lengths when you stand in another town.',
  play: 'click',
  mood: 'quiet',
  tags: ['chart', 'distance', 'map', 'signpost', 'bar'],
  height: 400,
  film: ['click:Vilhelmina', 'wait:1400', 'click:Lycksele'],
};

const towns = [
  { name: 'Örnsköldsvik', lat: 63.29, lon: 18.72 },
  { name: 'Lycksele', lat: 64.6, lon: 18.67 },
  { name: 'Vilhelmina', lat: 64.62, lon: 16.65 },
];

const stores = [
  { name: 'Umeå', lat: 63.83, lon: 20.26 },
  { name: 'Sundsvall', lat: 62.39, lon: 17.31 },
  { name: 'Östersund', lat: 63.18, lon: 14.64 },
  { name: 'Arvidsjaur', lat: 65.59, lon: 19.17 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 440 }}>
      <FingerpostDistances label="Distance to our stores as the crow flies" towns={towns} places={stores} />
    </div>
  );
}
