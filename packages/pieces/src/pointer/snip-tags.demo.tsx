import type { PieceMeta } from '../kit/meta.ts';
import { SnipTags } from './snip-tags.tsx';

export const meta: PieceMeta = {
  title: 'Snip tags',
  summary: 'Filters hang on strings. Swipe across the strings and every one you cross parts, so its tag drops away. One button ties the last ones back.',
  play: 'drag',
  mood: 'loud',
  film: ['drag:170,5:css=li:first-child .sp-snip-tags-string'],
  tags: ['filters', 'chips', 'remove', 'swipe', 'cut'],
  height: 260,
};

export default function Demo() {
  return <SnipTags defaultTags={['Wool', 'Size M', 'In stock']} />;
}
