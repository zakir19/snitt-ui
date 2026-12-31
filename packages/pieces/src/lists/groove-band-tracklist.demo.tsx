import type { PieceMeta } from '../kit/meta.ts';
import { GrooveBandTracklist } from './groove-band-tracklist.tsx';

export const meta: PieceMeta = {
  title: 'Groove band tracklist',
  summary: 'Tracks lie as bands on a record side, each as tall as its length, and picking one sends an arm across to settle on its lead-in.',
  play: 'click',
  mood: 'loud',
  tags: ['tracklist', 'music', 'playlist', 'record', 'player'],
  height: 370,
  film: ['click:Night train'],
};

const side = [
  { title: 'First frost', seconds: 214 },
  { title: 'Over the pass', seconds: 327 },
  { title: 'Night train', seconds: 188 },
  { title: 'Lantern', seconds: 145 },
  { title: 'Thaw', seconds: 262 },
];

export default function Demo() {
  return <GrooveBandTracklist tracks={side} />;
}
