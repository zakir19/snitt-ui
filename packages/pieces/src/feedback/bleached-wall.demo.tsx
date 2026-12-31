import type { PieceMeta } from '../kit/meta.ts';
import { BleachedWall } from './bleached-wall.tsx';

export const meta: PieceMeta = {
  title: 'Bleached wall',
  summary: 'A deleted page shows the unfaded rectangle where a picture used to hang, with its bare nail still swinging and a dust line under it.',
  play: 'load',
  mood: 'quiet',
  tags: ['404', 'empty state', 'deleted', 'wallpaper', 'page'],
  controls: { heading: { type: 'text', value: 'This page was taken down' } },
  height: 440,
};

export default function Demo({ heading = 'This page was taken down' }: { heading?: string }) {
  return (
    <BleachedWall key={heading} heading={heading} action="See the new collection" href="#collection">
      The spring lookbook is no longer on show.
    </BleachedWall>
  );
}
